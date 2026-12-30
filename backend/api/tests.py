from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import (
    Category,
    GoogleReview,
    LoyaltyMember,
    MenuItem,
    SiteSetting,
    VideoTestimonial,
)

User = get_user_model()


class CrownSekuwaAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_superuser(
            username='admin',
            email='admin@crownsekuwa.local',
            password='StrongTestPassword123!',
        )

        self.setting = SiteSetting.get_solo()
        self.setting.restaurant_name = 'Crown Sekuwa'
        self.setting.google_rating = Decimal('4.9')
        self.setting.google_review_url = 'https://g.page/r/example'
        self.setting.save()

        self.cat_grill = Category.objects.create(
            name='Sekuwa & Grill',
            slug='sekuwa-grill',
            order=1,
            is_active=True,
        )
        self.cat_inactive = Category.objects.create(
            name='Seasonal',
            slug='seasonal',
            order=2,
            is_active=False,
        )
        self.item_featured = MenuItem.objects.create(
            category=self.cat_grill,
            name='Mutton Sekuwa',
            price=680,
            is_available=True,
            is_featured=True,
            order=1,
        )
        self.item_unavailable = MenuItem.objects.create(
            category=self.cat_grill,
            name='Sold Out Item',
            price=500,
            is_available=False,
            is_featured=True,
            order=2,
        )
        self.item_regular = MenuItem.objects.create(
            category=self.cat_grill,
            name='Buff Sukuti',
            price=450,
            is_available=True,
            is_featured=False,
            order=3,
        )
        MenuItem.objects.create(
            category=self.cat_inactive,
            name='Hidden Seasonal',
            price=400,
            is_available=True,
            is_featured=True,
        )

        self.testimonial_featured = VideoTestimonial.objects.create(
            customer_name='Bina Rai',
            role_or_label='Food Vlogger',
            video_url='https://example.com/reel.mp4',
            is_featured=True,
            order=1,
        )
        VideoTestimonial.objects.create(
            customer_name='Hidden Guest',
            video_url='https://example.com/hidden.mp4',
            is_featured=False,
            order=2,
        )

        self.review_visible = GoogleReview.objects.create(
            author_name='Kiran Lama',
            rating=5,
            text='Amazing smoky flavor!',
            source=GoogleReview.SOURCE_GOOGLE,
            is_visible=True,
        )
        GoogleReview.objects.create(
            author_name='Hidden Reviewer',
            rating=3,
            text='Should not appear publicly.',
            is_visible=False,
        )

    def _authenticate_admin(self):
        token_resp = self.client.post(
            reverse('token_obtain_pair'),
            {'username': 'admin', 'password': 'StrongTestPassword123!'},
            format='json',
        )
        self.assertEqual(token_resp.status_code, status.HTTP_200_OK)
        access = token_resp.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

    # --- Public read routes ---

    def test_public_settings_endpoint(self):
        resp = self.client.get(reverse('public-settings'))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['restaurant_name'], 'Crown Sekuwa')
        self.assertEqual(resp.data['address'], 'Lalitpur, Nepal')

    def test_public_menu_filters_active_available_and_featured(self):
        resp = self.client.get(reverse('public-menu'))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        items = resp.data[0]['items']
        item_names = [item['name'] for item in items]
        self.assertEqual(item_names, ['Mutton Sekuwa', 'Buff Sukuti'])

        resp_featured = self.client.get(reverse('public-menu') + '?featured=true')
        self.assertEqual(resp_featured.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item['name'] for item in resp_featured.data[0]['items']],
            ['Mutton Sekuwa'],
        )

        resp_cat = self.client.get(reverse('public-menu') + '?category=sekuwa-grill')
        self.assertEqual(resp_cat.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp_cat.data), 1)

        resp_empty = self.client.get(reverse('public-menu') + '?category=nonexistent')
        self.assertEqual(resp_empty.status_code, status.HTTP_200_OK)
        self.assertEqual(resp_empty.data, [])

    def test_public_testimonials_only_featured(self):
        resp = self.client.get(reverse('public-testimonials'))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        self.assertEqual(resp.data[0]['customer_name'], 'Bina Rai')

    def test_public_reviews_includes_rating_and_only_visible(self):
        resp = self.client.get(reverse('public-reviews'))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(str(resp.data['google_rating']), '4.9')
        self.assertEqual(resp.data['google_review_url'], 'https://g.page/r/example')
        self.assertEqual(len(resp.data['reviews']), 1)
        self.assertEqual(resp.data['reviews'][0]['author_name'], 'Kiran Lama')

    def test_public_loyalty_check_privacy_and_validation(self):
        bad_resp = self.client.get(reverse('public-loyalty-check') + '?phone=123')
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)

        miss_resp = self.client.get(reverse('public-loyalty-check') + '?phone=9849999999')
        self.assertEqual(miss_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(miss_resp.data['found'])
        self.assertEqual(miss_resp.data['visits'], 0)
        self.assertEqual(miss_resp.data['visits_remaining'], 7)

        LoyaltyMember.objects.create(phone='9841222333', name='Nisha', visits=3, total_lifetime_visits=3)
        LoyaltyMember.objects.create(phone='9841444555', name='Other Guest', visits=7, reward_code='CROWN-ABCD')

        hit_resp = self.client.get(reverse('public-loyalty-check') + '?phone=9841-222-333')
        self.assertEqual(hit_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(hit_resp.data['name'], 'Nisha')
        self.assertEqual(hit_resp.data['visits'], 3)
        self.assertEqual(hit_resp.data['visits_remaining'], 4)
        self.assertEqual(hit_resp.data['reward_code'], '')
        self.assertNotIn('phone', hit_resp.data)

    # --- JWT protection on admin routes ---

    def test_admin_endpoints_require_jwt(self):
        protected_checks = [
            ('get', reverse('admin-settings')),
            ('patch', reverse('admin-settings')),
            ('get', reverse('admin-categories-list')),
            ('post', reverse('admin-categories-list')),
            ('get', reverse('admin-menu-items-list')),
            ('get', reverse('admin-testimonials-list')),
            ('get', reverse('admin-reviews-list')),
            ('post', reverse('admin-reviews-sync-google')),
            ('get', reverse('admin-loyalty-list')),
            ('post', reverse('admin-loyalty-stamp')),
            ('post', reverse('admin-loyalty-redeem', kwargs={'pk': 1})),
        ]
        for method, url in protected_checks:
            resp = getattr(self.client, method)(url)
            self.assertEqual(
                resp.status_code,
                status.HTTP_401_UNAUTHORIZED,
                msg=f'{method.upper()} {url} should require JWT',
            )

    def test_admin_crud_and_settings_update_with_jwt(self):
        self._authenticate_admin()

        patch_resp = self.client.patch(
            reverse('admin-settings'),
            {'hero_headline': 'Charcoal Perfection in Lalitpur'},
            format='json',
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data['hero_headline'], 'Charcoal Perfection in Lalitpur')

        cat_resp = self.client.post(
            reverse('admin-categories-list'),
            {'name': 'Drinks', 'slug': 'drinks', 'order': 5, 'is_active': True},
            format='json',
        )
        self.assertEqual(cat_resp.status_code, status.HTTP_201_CREATED)

        item_resp = self.client.post(
            reverse('admin-menu-items-list'),
            {
                'category': cat_resp.data['id'],
                'name': 'Mint Lemon Soda',
                'price': 180,
                'is_veg': True,
                'is_available': True,
            },
            format='json',
        )
        self.assertEqual(item_resp.status_code, status.HTTP_201_CREATED)

    # --- Google Reviews sync graceful failure & success ---

    @override_settings(GOOGLE_MAPS_API_KEY='', GOOGLE_PLACES_API_KEY='')
    def test_sync_google_fails_gracefully_without_config(self):
        self._authenticate_admin()
        resp = self.client.post(reverse('admin-reviews-sync-google'))
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(resp.data['synced'])
        self.assertFalse(resp.data['configured'])
        self.assertIn('GOOGLE_MAPS_API_KEY', resp.data['detail'])

    @override_settings(GOOGLE_MAPS_API_KEY='test-key', GOOGLE_PLACES_API_KEY='test-key')
    @patch('api.google_reviews.urllib.request.urlopen')
    def test_sync_google_updates_rating_and_deduplicates_reviews(self, mock_urlopen):
        self.setting.google_place_id = 'ChIJTestPlaceId'
        self.setting.save()

        mock_response = MagicMock()
        mock_response.read.return_value = (
            b'{"rating": 4.7, "reviews": ['
            b'{"rating": 5, "relativePublishTimeDescription": "1 week ago", '
            b'"authorAttribution": {"displayName": "Maya Gurung", "photoUri": "https://example.com/p.jpg"}, '
            b'"text": {"text": "Best sekuwa around!"}}'
            b']}'
        )
        mock_response.__enter__.return_value = mock_response
        mock_urlopen.return_value = mock_response

        self._authenticate_admin()
        first = self.client.post(reverse('admin-reviews-sync-google'))
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data['created'], 1)
        self.assertEqual(str(first.data['google_rating']), '4.7')

        second = self.client.post(reverse('admin-reviews-sync-google'))
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(second.data['created'], 0)
        self.assertEqual(second.data['updated'], 1)

    # --- 7-visit Loyalty Stamp + Reward Code + Redeem Cycle ---

    def test_loyalty_seven_visit_stamp_reward_and_redeem_cycle(self):
        self._authenticate_admin()
        stamp_url = reverse('admin-loyalty-stamp')

        # Stamp 1 creates member
        resp1 = self.client.post(
            stamp_url,
            {'phone': '+977 9841-555-666', 'name': 'Sita Karki'},
            format='json',
        )
        self.assertEqual(resp1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(resp1.data['created'])
        self.assertFalse(resp1.data['reward_unlocked'])
        member_id = resp1.data['member']['id']
        self.assertEqual(resp1.data['member']['visits'], 1)
        self.assertEqual(resp1.data['member']['total_lifetime_visits'], 1)

        # Stamps 2..6
        for expected in range(2, 7):
            resp = self.client.post(stamp_url, {'phone': '9779841555666'}, format='json')
            self.assertEqual(resp.status_code, status.HTTP_200_OK)
            self.assertEqual(resp.data['member']['visits'], expected)
            self.assertFalse(resp.data['reward_unlocked'])
            self.assertEqual(resp.data['member']['reward_code'], '')

        # Stamp 7 unlocks CROWN-XXXX reward code
        resp7 = self.client.post(stamp_url, {'phone': '9779841555666'}, format='json')
        self.assertEqual(resp7.status_code, status.HTTP_200_OK)
        self.assertTrue(resp7.data['reward_unlocked'])
        reward_code = resp7.data['member']['reward_code']
        self.assertRegex(reward_code, r'^CROWN-[A-HJ-NP-Z2-9]{4}$')
        self.assertEqual(resp7.data['member']['visits'], 7)
        self.assertEqual(resp7.data['member']['total_lifetime_visits'], 7)

        # Public check reveals unlocked reward code
        self.client.credentials()
        check_resp = self.client.get(reverse('public-loyalty-check') + '?phone=9779841555666')
        self.assertEqual(check_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(check_resp.data['reward_unlocked'])
        self.assertEqual(check_resp.data['reward_code'], reward_code)
        self.assertEqual(check_resp.data['visits_remaining'], 0)

        # Extra stamp before redeem is blocked cleanly
        self._authenticate_admin()
        extra_resp = self.client.post(stamp_url, {'phone': '9779841555666'}, format='json')
        self.assertEqual(extra_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Redeem marks claimed and resets visits to 0
        redeem_url = reverse('admin-loyalty-redeem', kwargs={'pk': member_id})
        redeem_resp = self.client.post(redeem_url)
        self.assertEqual(redeem_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(redeem_resp.data['redeemed_code'], reward_code)
        self.assertTrue(redeem_resp.data['member']['reward_claimed'])
        self.assertEqual(redeem_resp.data['member']['visits'], 0)
        self.assertEqual(redeem_resp.data['member']['total_lifetime_visits'], 7)

        # Double redeem is rejected
        redeem_again = self.client.post(redeem_url)
        self.assertEqual(redeem_again.status_code, status.HTTP_400_BAD_REQUEST)

        # Next stamp begins new cycle while keeping lifetime visits intact
        next_cycle = self.client.post(stamp_url, {'phone': '9779841555666'}, format='json')
        self.assertEqual(next_cycle.status_code, status.HTTP_200_OK)
        self.assertEqual(next_cycle.data['member']['visits'], 1)
        self.assertEqual(next_cycle.data['member']['total_lifetime_visits'], 8)

    # --- Seed command idempotency ---

    def test_seed_command_is_idempotent(self):
        Category.objects.all().delete()
        MenuItem.objects.all().delete()
        GoogleReview.objects.all().delete()
        LoyaltyMember.objects.all().delete()

        call_command('seed_crown_sekuwa')
        call_command('seed_crown_sekuwa')

        self.assertEqual(SiteSetting.objects.count(), 1)
        self.assertEqual(Category.objects.count(), 5)
        self.assertEqual(MenuItem.objects.count(), 10)
        self.assertEqual(GoogleReview.objects.count(), 3)
        self.assertEqual(LoyaltyMember.objects.count(), 1)
        member = LoyaltyMember.objects.first()
        self.assertEqual(member.visits, 5)
