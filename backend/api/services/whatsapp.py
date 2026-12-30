import json
import os
import re
import urllib.error
import urllib.request

from django.conf import settings
from dotenv import load_dotenv

from api.models import Order, SiteSetting


def normalize_whatsapp_number(raw: str) -> str:
    """Strip non-digits (+, spaces, dashes, etc.) and normalize 10-digit Nepal numbers to 977..."""
    digits = re.sub(r'\D', '', raw or '')
    if len(digits) == 10 and digits.startswith(('96', '97', '98')):
        digits = f'977{digits}'
    return digits


def format_order_whatsapp_message(order: Order) -> str:
    """Build a crisp, readable kitchen ticket message for WhatsApp."""
    lines = [
        f'*NEW ORDER #{order.id} — Crown Sekuwa*',
        f'Customer: {order.customer_name}',
        f'Phone: {order.customer_phone}',
        f'Type: {order.get_order_type_display()}',
    ]
    if order.address:
        lines.append(f'Address: {order.address}')
    if order.notes:
        lines.append(f'Notes: {order.notes}')

    lines.append('')
    lines.append('*Items:*')
    for item in order.items or []:
        name = str(item.get('name', 'Item'))
        qty = int(item.get('quantity', 1) or 1)
        price = int(item.get('price', 0) or 0)
        lines.append(f'• {qty}x {name} — NPR {price * qty}')

    lines.append('')
    lines.append(f'*Total: NPR {order.total_amount}*')
    return '\n'.join(lines)


def format_loyalty_claim_whatsapp_message(
    *,
    name: str,
    phone: str,
    reward_code: str,
) -> str:
    """Build a clean loyalty reward claim alert for the restaurant WhatsApp."""
    return '\n'.join(
        [
            '*Crown Sekuwa Loyalty Reward Claim*',
            f'Customer: {name or "Valued Guest"}',
            f'Phone: {phone}',
            f'Reward Code: {reward_code}',
        ]
    )


def _post_to_whatsapp_sidecar(
    label: str,
    message_text: str,
    timeout: int = 5,
) -> bool:
    """Shared server-side sender posting to the local neonize WhatsApp sidecar.

    Prioritizes SiteSetting.whatsapp_number (configured in /admin), falling back
    to RESTAURANT_WHATSAPP_NUMBER from .env. Always fails gracefully so calling
    endpoints never crash if the sidecar is offline or disconnected.
    """
    load_dotenv(settings.BASE_DIR / '.env')

    service_url = (
        getattr(settings, 'WHATSAPP_SERVICE_URL', '')
        or os.getenv('WHATSAPP_SERVICE_URL', 'http://localhost:3001')
        or ''
    ).strip().rstrip('/')
    internal_token = (
        getattr(settings, 'WHATSAPP_INTERNAL_TOKEN', '')
        or os.getenv('WHATSAPP_INTERNAL_TOKEN', '')
        or ''
    ).strip()

    site_number = (SiteSetting.get_solo().whatsapp_number or '').strip()
    env_number = (
        getattr(settings, 'RESTAURANT_WHATSAPP_NUMBER', '')
        or os.getenv('RESTAURANT_WHATSAPP_NUMBER', '')
        or ''
    ).strip()
    target_number = normalize_whatsapp_number(site_number or env_number)

    if not service_url or not target_number:
        print(
            f'[WhatsApp] Missing service URL or recipient number for {label}. '
            'Alert skipped.'
        )
        return False

    if not internal_token:
        print(
            f'[WhatsApp] WARNING: WHATSAPP_INTERNAL_TOKEN is blank while sending '
            f'{label}. Check backend/.env.'
        )

    endpoint = f'{service_url}/send-message'
    payload = {
        'number': target_number,
        'message': message_text,
    }
    headers = {
        'Content-Type': 'application/json',
    }
    if internal_token:
        headers['x-internal-token'] = internal_token

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode('utf-8'),
        headers=headers,
        method='POST',
    )

    print(f'[WhatsApp] Sending {label} to {target_number}...')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if 200 <= resp.status < 300:
                print(f'[WhatsApp] Sent {label} -> {resp.status} OK')
                return True
            raw_body = resp.read().decode('utf-8', errors='replace').strip()
            print(
                f'[WhatsApp] Error {label} -> HTTP {resp.status}: '
                f'{raw_body or resp.reason}'
            )
            return False
    except urllib.error.HTTPError as exc:
        raw_body = ''
        try:
            raw_body = exc.read().decode('utf-8', errors='replace').strip()
        except Exception:
            raw_body = str(exc.reason)
        print(
            f'[WhatsApp] Error {label} -> HTTP {exc.code}: '
            f'{raw_body or exc.reason}'
        )
        return False
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(
            f'[WhatsApp] Error {label} -> {exc}. '
            'Request completed safely.'
        )
        return False


def send_whatsapp_order_alert(order: Order, timeout: int = 5) -> bool:
    """Dispatch an automatic order alert to the restaurant WhatsApp."""
    return _post_to_whatsapp_sidecar(
        label=f'Order #{order.id}',
        message_text=format_order_whatsapp_message(order),
        timeout=timeout,
    )


def send_whatsapp_loyalty_claim_alert(
    *,
    name: str,
    phone: str,
    reward_code: str,
    timeout: int = 5,
) -> bool:
    """Dispatch a loyalty reward claim alert to the restaurant WhatsApp."""
    return _post_to_whatsapp_sidecar(
        label=f'Loyalty Claim {reward_code}',
        message_text=format_loyalty_claim_whatsapp_message(
            name=name,
            phone=phone,
            reward_code=reward_code,
        ),
        timeout=timeout,
    )
