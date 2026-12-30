from django.contrib import admin

from .models import (
    Category,
    GoogleReview,
    LoyaltyMember,
    MenuItem,
    Order,
    SiteSetting,
    VideoTestimonial,
)


@admin.register(SiteSetting)
class SiteSettingAdmin(admin.ModelAdmin):
    list_display = ('restaurant_name', 'address', 'phone_display', 'google_rating', 'updated_at')
    readonly_fields = ('updated_at',)

    def has_add_permission(self, request):
        return not SiteSetting.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'is_veg', 'is_featured', 'is_available', 'order')
    list_editable = ('price', 'is_featured', 'is_available', 'order')
    list_filter = ('category', 'is_veg', 'is_featured', 'is_available')
    search_fields = ('name', 'description', 'category__name')


@admin.register(VideoTestimonial)
class VideoTestimonialAdmin(admin.ModelAdmin):
    list_display = ('customer_name', 'role_or_label', 'is_featured', 'order', 'created_at')
    list_editable = ('is_featured', 'order')
    list_filter = ('is_featured',)
    search_fields = ('customer_name', 'role_or_label', 'caption')


@admin.register(GoogleReview)
class GoogleReviewAdmin(admin.ModelAdmin):
    list_display = ('author_name', 'rating', 'source', 'relative_time', 'is_visible', 'created_at')
    list_editable = ('is_visible',)
    list_filter = ('source', 'rating', 'is_visible')
    search_fields = ('author_name', 'text')


@admin.register(LoyaltyMember)
class LoyaltyMemberAdmin(admin.ModelAdmin):
    list_display = (
        'phone',
        'name',
        'visits',
        'total_lifetime_visits',
        'reward_code',
        'reward_claimed',
        'last_visit_at',
    )
    list_filter = ('reward_claimed',)
    search_fields = ('phone', 'name', 'reward_code')
    readonly_fields = ('created_at',)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'customer_name',
        'customer_phone',
        'order_type',
        'total_amount',
        'status',
        'created_at',
    )
    list_editable = ('status',)
    list_filter = ('status', 'order_type')
    search_fields = ('customer_name', 'customer_phone', 'address')
    readonly_fields = ('created_at', 'total_amount', 'items')
