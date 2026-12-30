from django.core.management.base import BaseCommand

from api.google_reviews import sync_google_places_reviews


class Command(BaseCommand):
    help = (
        'Fetch rating, total review count, and latest reviews from Google Places API (New) '
        'using GOOGLE_MAPS_API_KEY and SiteSetting.google_place_id.'
    )

    def handle(self, *args, **options):
        result = sync_google_places_reviews()

        if not result.configured:
            self.stdout.write(self.style.WARNING(result.detail))
            self.stdout.write(
                'Skipping sync cleanly. Set GOOGLE_MAPS_API_KEY in backend/.env and '
                'configure google_place_id in /admin -> Site Settings when ready.'
            )
            return

        if not result.synced:
            self.stderr.write(self.style.ERROR(result.detail))
            return

        self.stdout.write(self.style.SUCCESS(result.detail))
