import re
import secrets
from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

REWARD_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
LOYALTY_TARGET_VISITS = 7


def normalize_phone(raw_phone: str) -> str:
    """Return digits-only representation of a phone number for consistent lookups."""
    return re.sub(r'\D', '', raw_phone or '')


def generate_reward_code() -> str:
    """Generate a unique CROWN-XXXX reward code using unambiguous characters."""
    for _ in range(50):
        suffix = ''.join(secrets.choice(REWARD_CODE_ALPHABET) for _ in range(4))
        code = f'CROWN-{suffix}'
        if not LoyaltyMember.objects.filter(reward_code=code).exists():
            return code
    raise RuntimeError('Unable to generate a unique loyalty reward code.')


class SiteSetting(models.Model):
    restaurant_name = models.CharField(max_length=120, default='Crown Sekuwa')
    tagline = models.CharField(
        max_length=200,
        default='Authentic Nepali Charcoal Grill & Sekuwa',
    )
    hero_headline = models.CharField(
        max_length=200,
        default='Fire-Kissed Nepali Tradition',
    )
    hero_subtext = models.TextField(
        blank=True,
        default=(
            'Hand-marinated Himalayan spices, glowing charcoal embers, and warm '
            'Nepali hospitality in the heart of Lalitpur.'
        ),
    )
    hero_video = models.FileField(upload_to='hero/', null=True, blank=True)
    hero_video_url = models.URLField(blank=True)
    logo = models.ImageField(upload_to='brand/', null=True, blank=True)
    whatsapp_number = models.CharField(
        max_length=20,
        blank=True,
        default='9779800000000',
        help_text='Digits only with country code, e.g. 97798XXXXXXXX',
    )
    phone_display = models.CharField(
        max_length=40,
        blank=True,
        default='+977 980-000-0000',
    )
    email = models.EmailField(blank=True, default='')
    address = models.CharField(max_length=255, default='Lalitpur, Nepal')
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    google_maps_url = models.URLField(blank=True)
    google_review_url = models.URLField(blank=True)
    google_place_id = models.CharField(max_length=128, blank=True)
    google_rating = models.DecimalField(
        max_digits=2,
        decimal_places=1,
        default=Decimal('4.8'),
        validators=[MinValueValidator(Decimal('1.0')), MaxValueValidator(Decimal('5.0'))],
    )
    opening_hours = models.TextField(
        blank=True,
        default='Sun–Sat: 11:30 AM – 10:30 PM',
    )
    about_story = models.TextField(
        blank=True,
        default=(
            'Rooted in the culinary heritage of Nepal, Crown Sekuwa brings together '
            'time-honored spice blends, slow charcoal roasting, and generous '
            'feasting crafted for families and friends in Lalitpur.'
        ),
    )
    instagram_url = models.URLField(blank=True)
    facebook_url = models.URLField(blank=True)
    tiktok_url = models.URLField(blank=True)
    footer_text = models.CharField(
        max_length=255,
        blank=True,
        default='Crafted with tradition & fire.',
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Site Setting'
        verbose_name_plural = 'Site Settings'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_solo(cls) -> 'SiteSetting':
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self) -> str:
        return self.restaurant_name


class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name_plural = 'Categories'

    def __str__(self) -> str:
        return self.name


class MenuItem(models.Model):
    category = models.ForeignKey(
        Category,
        related_name='items',
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    price = models.PositiveIntegerField(help_text='Price in NPR')
    image = models.ImageField(upload_to='menu/', null=True, blank=True)
    is_veg = models.BooleanField(default=False)
    is_available = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self) -> str:
        return f'{self.name} (NPR {self.price})'


class VideoTestimonial(models.Model):
    customer_name = models.CharField(max_length=120)
    role_or_label = models.CharField(max_length=100, blank=True)
    video_file = models.FileField(upload_to='testimonials/', null=True, blank=True)
    video_url = models.URLField(blank=True)
    thumbnail = models.ImageField(
        upload_to='testimonials/thumbs/',
        null=True,
        blank=True,
    )
    caption = models.TextField(blank=True)
    is_featured = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self) -> str:
        return self.customer_name


class GoogleReview(models.Model):
    SOURCE_GOOGLE = 'google'
    SOURCE_MANUAL = 'manual'
    SOURCE_WEBSITE = 'website'
    SOURCE_CHOICES = [
        (SOURCE_GOOGLE, 'Google'),
        (SOURCE_MANUAL, 'Manual'),
        (SOURCE_WEBSITE, 'Website'),
    ]

    author_name = models.CharField(max_length=120)
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    text = models.TextField()
    relative_time = models.CharField(max_length=60, blank=True)
    profile_photo_url = models.URLField(blank=True)
    source = models.CharField(
        max_length=16,
        choices=SOURCE_CHOICES,
        default=SOURCE_MANUAL,
    )
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.author_name} ({self.rating}/5)'


class LoyaltyMember(models.Model):
    phone = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=120, blank=True)
    visits = models.PositiveSmallIntegerField(
        default=0,
        validators=[MaxValueValidator(LOYALTY_TARGET_VISITS)],
    )
    total_lifetime_visits = models.PositiveIntegerField(default=0)
    reward_code = models.CharField(max_length=16, blank=True)
    reward_claimed = models.BooleanField(default=False)
    last_visit_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-last_visit_at', '-created_at']

    @property
    def visits_remaining(self) -> int:
        return max(0, LOYALTY_TARGET_VISITS - self.visits)

    @property
    def reward_unlocked(self) -> bool:
        return bool(self.visits >= LOYALTY_TARGET_VISITS and self.reward_code and not self.reward_claimed)

    def __str__(self) -> str:
        label = self.name or 'Guest'
        return f'{label} ({self.phone}) — {self.visits}/{LOYALTY_TARGET_VISITS}'


class Order(models.Model):
    ORDER_TYPE_DELIVERY = 'delivery'
    ORDER_TYPE_PICKUP = 'pickup'
    ORDER_TYPE_CHOICES = [
        (ORDER_TYPE_DELIVERY, 'Delivery'),
        (ORDER_TYPE_PICKUP, 'Pickup'),
    ]

    STATUS_RECEIVED = 'received'
    STATUS_PREPARING = 'preparing'
    STATUS_READY = 'ready'
    STATUS_DELIVERED = 'delivered'
    STATUS_CHOICES = [
        (STATUS_RECEIVED, 'Received'),
        (STATUS_PREPARING, 'Preparing'),
        (STATUS_READY, 'Ready'),
        (STATUS_DELIVERED, 'Delivered'),
    ]

    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=30)
    order_type = models.CharField(
        max_length=16,
        choices=ORDER_TYPE_CHOICES,
        default=ORDER_TYPE_DELIVERY,
    )
    address = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)
    items = models.JSONField(default=list)
    total_amount = models.PositiveIntegerField(help_text='Total order amount in NPR')
    status = models.CharField(
        max_length=16,
        choices=STATUS_CHOICES,
        default=STATUS_RECEIVED,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'Order #{self.pk} — {self.customer_name} (NPR {self.total_amount})'
