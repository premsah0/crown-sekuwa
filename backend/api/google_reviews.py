import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.core.cache import cache

from .models import GoogleReview, SiteSetting

SYNC_CACHE_KEY = 'crown_sekuwa_google_reviews_last_sync'
META_CACHE_KEY = 'crown_sekuwa_google_reviews_meta'
DEFAULT_CACHE_TTL = 12 * 60 * 60  # 12 hours


@dataclass
class GoogleSyncResult:
    synced: bool
    configured: bool
    detail: str
    status_code: int = 200
    created: int = 0
    updated: int = 0
    user_rating_count: int | None = None
    google_rating: Decimal | None = None


def get_google_maps_api_key() -> str:
    return (
        getattr(settings, 'GOOGLE_MAPS_API_KEY', '')
        or getattr(settings, 'GOOGLE_PLACES_API_KEY', '')
        or ''
    ).strip()


def get_google_place_id(setting: SiteSetting | None = None) -> str:
    if setting is None:
        setting = SiteSetting.get_solo()
    return (
        getattr(settings, 'GOOGLE_PLACE_ID', '')
        or (setting.google_place_id or '')
        or ''
    ).strip()


def get_cached_google_reviews_meta() -> dict:
    meta = cache.get(META_CACHE_KEY)
    return meta if isinstance(meta, dict) else {}


def build_google_review_url(setting: SiteSetting | None = None) -> str:
    if setting is None:
        setting = SiteSetting.get_solo()
    if (setting.google_review_url or '').strip():
        return setting.google_review_url.strip()
    place_id = get_google_place_id(setting)
    if place_id:
        return f'https://search.google.com/local/writereview?placeid={place_id}'
    return ''


def sync_google_places_reviews(timeout: int = 10) -> GoogleSyncResult:
    """Fetch rating & reviews from Google Places API (New) and upsert locally."""
    api_key = get_google_maps_api_key()
    setting = SiteSetting.get_solo()
    place_id = (setting.google_place_id or '').strip() or get_google_place_id(setting)

    if not api_key or not place_id:
        missing: list[str] = []
        if not api_key:
            missing.append('GOOGLE_MAPS_API_KEY (or GOOGLE_PLACES_API_KEY) environment variable')
        if not place_id:
            missing.append('GOOGLE_PLACE_ID / google_place_id in Site Settings')
        return GoogleSyncResult(
            synced=False,
            configured=False,
            status_code=400,
            detail=(
                f'Google Reviews sync is not configured yet. Missing: {", ".join(missing)}.'
            ),
        )

    url = (
        f'https://places.googleapis.com/v1/places/{place_id}'
        '?fields=rating,userRatingCount,reviews'
    )
    req = urllib.request.Request(
        url,
        headers={
            'X-Goog-Api-Key': api_key,
        },
        method='GET',
    )

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as exc:
        return GoogleSyncResult(
            synced=False,
            configured=True,
            status_code=502,
            detail=f'Google Places API returned HTTP {exc.code}.',
        )
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        return GoogleSyncResult(
            synced=False,
            configured=True,
            status_code=502,
            detail=f'Failed to reach Google Places API: {exc}',
        )

    updated_fields: list[str] = []
    rating_val = payload.get('rating')
    if rating_val is not None:
        try:
            setting.google_rating = Decimal(str(round(float(rating_val), 1)))
            updated_fields.append('google_rating')
        except (InvalidOperation, ValueError, TypeError):
            pass

    if not setting.google_place_id and place_id:
        setting.google_place_id = place_id
        updated_fields.append('google_place_id')

    if updated_fields:
        updated_fields.append('updated_at')
        setting.save(update_fields=updated_fields)

    user_rating_count = payload.get('userRatingCount')
    if not isinstance(user_rating_count, int):
        user_rating_count = None

    created_count = 0
    updated_count = 0
    for item in payload.get('reviews', []) or []:
        author_attr = item.get('authorAttribution') or {}
        author_name = (author_attr.get('displayName') or 'Google Guest').strip()[:120]
        profile_photo_url = (author_attr.get('photoUri') or '').strip()
        text_obj = item.get('text') or item.get('originalText') or {}
        text = (text_obj.get('text') or '').strip()
        if not text:
            continue

        rating = item.get('rating') or 5
        try:
            rating = max(1, min(5, int(rating)))
        except (ValueError, TypeError):
            rating = 5

        relative_time = (item.get('relativePublishTimeDescription') or '').strip()[:60]

        _, created = GoogleReview.objects.update_or_create(
            source=GoogleReview.SOURCE_GOOGLE,
            author_name=author_name,
            text=text,
            defaults={
                'rating': rating,
                'relative_time': relative_time,
                'profile_photo_url': profile_photo_url,
                'is_visible': True,
            },
        )
        if created:
            created_count += 1
        else:
            updated_count += 1

    ttl = int(getattr(settings, 'GOOGLE_REVIEWS_CACHE_TTL_SECONDS', DEFAULT_CACHE_TTL))
    cache.set(SYNC_CACHE_KEY, True, timeout=ttl)
    cache.set(
        META_CACHE_KEY,
        {
            'rating': str(setting.google_rating),
            'user_rating_count': user_rating_count,
        },
        timeout=ttl,
    )

    count_suffix = (
        f' | rating {setting.google_rating} ({user_rating_count} total reviews)'
        if user_rating_count is not None
        else f' | rating {setting.google_rating}'
    )
    return GoogleSyncResult(
        synced=True,
        configured=True,
        status_code=200,
        created=created_count,
        updated=updated_count,
        user_rating_count=user_rating_count,
        google_rating=setting.google_rating,
        detail=(
            f'Synced Google reviews ({created_count} new, {updated_count} updated)'
            f'{count_suffix}.'
        ),
    )


def maybe_sync_google_reviews_cached() -> None:
    """Refresh Google reviews automatically at most once per 12-hour TTL.

    No-ops silently if GOOGLE_PLACES_API_KEY is blank (e.g. local dev) or if the
    cache is still fresh.
    """
    if not get_google_maps_api_key():
        return
    if cache.get(SYNC_CACHE_KEY):
        return
    # Prevent hammering the API on repeated errors by caching attempt for 15 minutes
    cache.set(SYNC_CACHE_KEY, True, timeout=15 * 60)
    try:
        sync_google_places_reviews(timeout=5)
    except Exception:
        pass
