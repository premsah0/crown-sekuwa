"""
URL configuration for Crown Sekuwa API.
"""
import os

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView


class ThrottledTokenObtainPairView(TokenObtainPairView):
    throttle_scope = 'auth'


DJANGO_ADMIN_PATH = (
    os.getenv('DJANGO_ADMIN_PATH', 'manage-crown-portal/').strip('/') + '/'
)

urlpatterns = [
    path(DJANGO_ADMIN_PATH, admin.site.urls),
    path('api/auth/token/', ThrottledTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/', include('api.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
