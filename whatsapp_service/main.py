"""Standalone pure-Python WhatsApp notification sidecar using neonize + FastAPI.

Run independently from Django / Gunicorn:
    cd whatsapp_service
    python3 -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    cp .env.example .env
    python main.py
"""

from __future__ import annotations

import logging
import os
import re
import secrets
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, status
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parent / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [WhatsApp Sidecar] %(levelname)s: %(message)s",
)
logger = logging.getLogger("crown_sekuwa_wa")

PORT = int(os.getenv("PORT", "3001"))
WHATSAPP_INTERNAL_TOKEN = os.getenv("WHATSAPP_INTERNAL_TOKEN", "").strip()
SESSION_DB = str(Path(__file__).resolve().parent / "crown_sekuwa_wa.sqlite3")

_state_lock = threading.Lock()
_connected = False
_wa_client = None
_wa_thread: threading.Thread | None = None


def set_connected(value: bool) -> None:
    global _connected
    with _state_lock:
        _connected = value


def is_connected() -> bool:
    with _state_lock:
        return _connected


def normalize_nepal_number(raw_number: str) -> str:
    """Strip non-digits and normalize 10-digit Nepal mobile numbers to 977..."""
    digits = re.sub(r"\D", "", raw_number or "")
    if len(digits) == 10 and digits.startswith(("96", "97", "98")):
        digits = f"977{digits}"
    return digits


def _run_neonize_client() -> None:
    """Initialize and run the neonize WhatsApp socket loop in a daemon thread."""
    global _wa_client
    try:
        from neonize.client import NewClient
        from neonize.events import ConnectedEv, DisconnectedEv, LoggedOutEv
    except ImportError as exc:
        logger.error("neonize is not installed (%s). Install requirements.txt.", exc)
        return

    client = NewClient(SESSION_DB)
    _wa_client = client

    @client.event(ConnectedEv)
    def on_connected(_client, _event) -> None:
        set_connected(True)
        logger.info("Connected to WhatsApp and ready to deliver order alerts.")

    @client.event(DisconnectedEv)
    def on_disconnected(_client, _event) -> None:
        set_connected(False)
        logger.warning("Disconnected from WhatsApp.")

    @client.event(LoggedOutEv)
    def on_logged_out(_client, _event) -> None:
        set_connected(False)
        logger.warning("Logged out of WhatsApp. Restart and re-scan QR code.")

    logger.info(
        "Starting neonize client (session: %s). Scan the QR code if shown below.",
        SESSION_DB,
    )
    try:
        client.connect()
    except Exception as exc:  # pragma: no cover - runtime socket loop
        set_connected(False)
        logger.error("neonize client stopped with error: %s", exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global _wa_thread
    if not WHATSAPP_INTERNAL_TOKEN:
        logger.warning(
            "WHATSAPP_INTERNAL_TOKEN is empty — all protected endpoints will return 401."
        )
    if _wa_thread is None or not _wa_thread.is_alive():
        _wa_thread = threading.Thread(
            target=_run_neonize_client,
            name="neonize-wa-client",
            daemon=True,
        )
        _wa_thread.start()
    yield
    set_connected(False)


IS_PRODUCTION = os.getenv("ENV", "production").strip().lower() == "production"

app = FastAPI(
    title="Crown Sekuwa WhatsApp Sidecar",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None if IS_PRODUCTION else "/docs",
    redoc_url=None if IS_PRODUCTION else "/redoc",
    openapi_url=None if IS_PRODUCTION else "/openapi.json",
)


def verify_internal_token(
    x_internal_token: str | None = Header(default=None, alias="x-internal-token"),
) -> None:
    if not WHATSAPP_INTERNAL_TOKEN or not x_internal_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing x-internal-token header.",
        )
    if not secrets.compare_digest(x_internal_token, WHATSAPP_INTERNAL_TOKEN):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing x-internal-token header.",
        )


class SendMessagePayload(BaseModel):
    number: str = Field(..., description="Recipient phone number (e.g. 97798XXXXXXXX)")
    message: str = Field(..., min_length=1, description="Plain text message to send")


def _client_is_actually_connected() -> bool:
    """Verify both our tracked event flag and neonize's live socket state."""
    if not is_connected() or _wa_client is None:
        return False
    live_flag = getattr(_wa_client, "is_connected", None)
    if callable(live_flag):
        try:
            return bool(live_flag())
        except Exception:
            return False
    if isinstance(live_flag, bool):
        return live_flag
    return True


@app.get("/status", dependencies=[Depends(verify_internal_token)])
def get_status() -> dict[str, bool]:
    return {"connected": _client_is_actually_connected()}


@app.post("/send-message", dependencies=[Depends(verify_internal_token)])
def send_message(payload: SendMessagePayload) -> dict[str, object]:
    if not _client_is_actually_connected():
        set_connected(False)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="WhatsApp client is not connected yet. Scan the terminal QR code first.",
        )

    recipient = normalize_nepal_number(payload.number)
    if len(recipient) < 10 or len(recipient) > 15:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid recipient phone number.",
        )

    try:
        from neonize.utils.jid import build_jid

        jid = build_jid(recipient)
        _wa_client.send_message(jid, payload.message)
    except Exception as exc:
        logger.error("Failed to send message to %s: %s", recipient, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to send WhatsApp message: {exc}",
        ) from exc

    logger.info("Sent WhatsApp message to %s.", recipient)
    return {"success": True, "message": "Sent"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "127.0.0.1"),
        port=PORT,
        reload=False,
    )
