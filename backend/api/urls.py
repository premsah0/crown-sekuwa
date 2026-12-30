from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminCategoryViewSet,
    AdminLoyaltyListView,
    AdminLoyaltyRedeemView,
    AdminLoyaltyStampView,
    AdminMenuItemViewSet,
    AdminOrderViewSet,
    AdminReviewViewSet,
    AdminSiteSettingView,
    AdminTestimonialViewSet,
    PublicLoyaltyCheckView,
    PublicLoyaltyClaimView,
    PublicMenuView,
    PublicOrderCreateView,
    PublicReviewsView,
    PublicSiteSettingView,
    PublicTestimonialsView,
)

admin_router = DefaultRouter()
admin_router.register('categories', AdminCategoryViewSet, basename='admin-categories')
admin_router.register('menu-items', AdminMenuItemViewSet, basename='admin-menu-items')
admin_router.register('testimonials', AdminTestimonialViewSet, basename='admin-testimonials')
admin_router.register('reviews', AdminReviewViewSet, basename='admin-reviews')
admin_router.register('orders', AdminOrderViewSet, basename='admin-orders')

urlpatterns = [
    # Public READ endpoints
    path('settings/', PublicSiteSettingView.as_view(), name='public-settings'),
    path('menu/', PublicMenuView.as_view(), name='public-menu'),
    path('testimonials/', PublicTestimonialsView.as_view(), name='public-testimonials'),
    path('reviews/', PublicReviewsView.as_view(), name='public-reviews'),
    path('loyalty/check/', PublicLoyaltyCheckView.as_view(), name='public-loyalty-check'),
    path('loyalty/claim/', PublicLoyaltyClaimView.as_view(), name='public-loyalty-claim'),
    path('orders/', PublicOrderCreateView.as_view(), name='public-orders'),
    # Protected ADMIN endpoints (JWT)
    path('admin/settings/', AdminSiteSettingView.as_view(), name='admin-settings'),
    path('admin/loyalty/', AdminLoyaltyListView.as_view(), name='admin-loyalty-list'),
    path('admin/loyalty/stamp/', AdminLoyaltyStampView.as_view(), name='admin-loyalty-stamp'),
    path(
        'admin/loyalty/<int:pk>/redeem/',
        AdminLoyaltyRedeemView.as_view(),
        name='admin-loyalty-redeem',
    ),
    path('admin/', include(admin_router.urls)),
]
