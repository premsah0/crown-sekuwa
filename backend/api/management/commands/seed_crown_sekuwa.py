from decimal import Decimal

from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import (
    Category,
    GoogleReview,
    LoyaltyMember,
    MenuItem,
    SiteSetting,
)

CATEGORIES = [
    {'name': 'Sekuwa & Grill', 'slug': 'sekuwa-grill', 'order': 1},
    {'name': 'Momo & Starters', 'slug': 'momo-starters', 'order': 2},
    {'name': 'Mains & Thali', 'slug': 'mains-thali', 'order': 3},
    {'name': 'Combos & Platters', 'slug': 'combos-platters', 'order': 4},
    {'name': 'Drinks', 'slug': 'drinks', 'order': 5},
]

MENU_ITEMS = [
    {
        'category_slug': 'sekuwa-grill',
        'name': 'Crown Special Mutton Sekuwa',
        'description': 'Charcoal-grilled bone-in goat marinated overnight in timur, mustard oil, and roasted Himalayan spices.',
        'price': 680,
        'is_veg': False,
        'is_featured': True,
        'order': 1,
    },
    {
        'category_slug': 'sekuwa-grill',
        'name': 'Smoked Chicken Sekuwa',
        'description': 'Tender boneless chicken thighs flame-seared over wood charcoal, served with puffed beaten rice and spicy achar.',
        'price': 480,
        'is_veg': False,
        'is_featured': True,
        'order': 2,
    },
    {
        'category_slug': 'sekuwa-grill',
        'name': 'Buff Sukuti Sadeko',
        'description': 'Fire-dried buffalo jerky tossed with charred tomatoes, fresh coriander, ginger, lime, and roasted chili.',
        'price': 450,
        'is_veg': False,
        'is_featured': False,
        'order': 3,
    },
    {
        'category_slug': 'momo-starters',
        'name': 'Jhol Buff Momo',
        'description': 'Hand-pleated steamed dumplings bathed in a rich roasted sesame, tomato, and Sichuan pepper broth.',
        'price': 280,
        'is_veg': False,
        'is_featured': True,
        'order': 1,
    },
    {
        'category_slug': 'momo-starters',
        'name': 'Charred Veg Paneer Momo',
        'description': 'Smoky grilled dumplings stuffed with spiced paneer and seasonal greens, paired with house tomato chutney.',
        'price': 310,
        'is_veg': True,
        'is_featured': False,
        'order': 2,
    },
    {
        'category_slug': 'mains-thali',
        'name': 'Royal Thakali Chicken Set',
        'description': 'Basmati rice, slow-simmered black lentil dal, local chicken curry, gundruk, saag, crispy papad, and ghee.',
        'price': 620,
        'is_veg': False,
        'is_featured': True,
        'order': 1,
    },
    {
        'category_slug': 'mains-thali',
        'name': 'Himalayan Veg Thali',
        'description': 'Steamed rice, yellow dal tadka, seasonal tarkari, spiced paneer gravy, radish pickle, and fresh greens.',
        'price': 520,
        'is_veg': True,
        'is_featured': False,
        'order': 2,
    },
    {
        'category_slug': 'combos-platters',
        'name': 'Crown Feast Sharing Platter',
        'description': 'Generous platter with mutton sekuwa, chicken sekuwa, buff choila, chiura, bhatmas sadeko, and house achars (serves 3–4).',
        'price': 1850,
        'is_veg': False,
        'is_featured': True,
        'order': 1,
    },
    {
        'category_slug': 'combos-platters',
        'name': 'Grill Master Veg Platter',
        'description': 'Smoked paneer tikka, crispy aloo sadeko, veg momo, bhatmas sadeko, beaten rice, and signature dips.',
        'price': 1150,
        'is_veg': True,
        'is_featured': False,
        'order': 2,
    },
    {
        'category_slug': 'drinks',
        'name': 'Fresh Mint Lemon Soda',
        'description': 'Chilled house lime cooler muddled with garden mint leaves, Himalayan black salt, and sparkling soda.',
        'price': 180,
        'is_veg': True,
        'is_featured': False,
        'order': 1,
    },
]

REVIEWS = [
    {
        'author_name': 'Suman Maharjan',
        'rating': 5,
        'text': 'Best charcoal-grilled mutton sekuwa in Lalitpur! Perfectly smoky, juicy, and the house achar hits every note.',
        'relative_time': '2 weeks ago',
        'source': GoogleReview.SOURCE_GOOGLE,
    },
    {
        'author_name': 'Pratiksha Tamang',
        'rating': 5,
        'text': 'Warm hospitality and generous sharing platters. The Crown Feast Platter and jhol momo are our go-to for family dinners.',
        'relative_time': '1 month ago',
        'source': GoogleReview.SOURCE_GOOGLE,
    },
    {
        'author_name': 'Rohan Shrestha',
        'rating': 5,
        'text': 'Clean ambience, authentic Nepali flavors, and quick service. Loved the grilled paneer momo and Thakali set too.',
        'relative_time': '1 month ago',
        'source': GoogleReview.SOURCE_MANUAL,
    },
]


class Command(BaseCommand):
    help = 'Idempotently seed initial Crown Sekuwa data for local development.'

    def handle(self, *args, **options):
        setting, created_setting = SiteSetting.objects.get_or_create(
            pk=1,
            defaults={
                'restaurant_name': 'Crown Sekuwa',
                'tagline': 'Authentic Nepali Charcoal Grill & Sekuwa',
                'hero_headline': 'Fire-Kissed Nepali Tradition',
                'hero_subtext': (
                    'Hand-marinated Himalayan spices, glowing charcoal embers, and warm '
                    'Nepali hospitality in the heart of Lalitpur.'
                ),
                'whatsapp_number': '9779800000000',
                'phone_display': '+977 980-000-0000',
                'address': 'Lalitpur, Nepal',
                'google_rating': Decimal('4.8'),
                'opening_hours': 'Sun–Sat: 11:30 AM – 10:30 PM',
                'about_story': (
                    'Rooted in the culinary heritage of Nepal, Crown Sekuwa brings together '
                    'time-honored spice blends, slow charcoal roasting, and generous '
                    'feasting crafted for families and friends in Lalitpur.'
                ),
                'footer_text': 'Crafted with tradition & fire.',
            },
        )
        self.stdout.write(
            f'SiteSetting: {"created" if created_setting else "already exists"} ({setting.restaurant_name})'
        )

        category_map = {}
        cat_created = 0
        for data in CATEGORIES:
            cat, created = Category.objects.update_or_create(
                slug=data['slug'],
                defaults={'name': data['name'], 'order': data['order'], 'is_active': True},
            )
            category_map[cat.slug] = cat
            if created:
                cat_created += 1
        self.stdout.write(f'Categories: {len(category_map)} ready ({cat_created} created)')

        items_created = 0
        for data in MENU_ITEMS:
            category = category_map[data['category_slug']]
            _, created = MenuItem.objects.get_or_create(
                category=category,
                name=data['name'],
                defaults={
                    'description': data['description'],
                    'price': data['price'],
                    'is_veg': data['is_veg'],
                    'is_available': True,
                    'is_featured': data['is_featured'],
                    'order': data['order'],
                },
            )
            if created:
                items_created += 1
        self.stdout.write(f'MenuItems: {len(MENU_ITEMS)} ready ({items_created} created)')

        reviews_created = 0
        for data in REVIEWS:
            _, created = GoogleReview.objects.get_or_create(
                author_name=data['author_name'],
                text=data['text'],
                defaults={
                    'rating': data['rating'],
                    'relative_time': data['relative_time'],
                    'source': data['source'],
                    'is_visible': True,
                },
            )
            if created:
                reviews_created += 1
        self.stdout.write(f'GoogleReviews: {len(REVIEWS)} ready ({reviews_created} created)')

        member, member_created = LoyaltyMember.objects.get_or_create(
            phone='9841000001',
            defaults={
                'name': 'Aarav Shrestha',
                'visits': 5,
                'total_lifetime_visits': 5,
                'reward_code': '',
                'reward_claimed': False,
                'last_visit_at': timezone.now(),
            },
        )
        self.stdout.write(
            f'LoyaltyMember: {"created" if member_created else "already exists"} '
            f'({member.phone}, {member.visits}/7 visits)'
        )

        self.stdout.write(self.style.SUCCESS('Crown Sekuwa seed complete.'))
