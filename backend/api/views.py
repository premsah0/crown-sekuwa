from django.db import transaction
from django.db.models import Prefetch, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework.views import APIView

from .google_reviews import (
    build_google_review_url,
    get_cached_google_reviews_meta,
    get_google_place_id,
    maybe_sync_google_reviews_cached,
    sync_google_places_reviews,
)
from .models import (
    Category,
    GoogleReview,
    LOYALTY_TARGET_VISITS,
    LoyaltyMember,
    MenuItem,
    Order,
    SiteSetting,
    VideoTestimonial,
    generate_reward_code,
    normalize_phone,
)
from .serializers import (
    CategorySerializer,
    GoogleReviewSerializer,
    LoyaltyCheckSerializer,
    LoyaltyClaimSerializer,
    LoyaltyMemberAdminSerializer,
    LoyaltyStampSerializer,
    MenuItemSerializer,
    OrderAdminSerializer,
    OrderCreateSerializer,
    PublicCategoryMenuSerializer,
    PublicReviewCreateSerializer,
    SiteSettingSerializer,
    VideoTestimonialSerializer,
)
from .services.whatsapp import (
    send_whatsapp_loyalty_claim_alert,
    send_whatsapp_order_alert,
)


# ---------------------------------------------------------------------------
# Public READ endpoints (AllowAny)
# ---------------------------------------------------------------------------


class PublicSiteSettingView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        setting = SiteSetting.get_solo()
        serializer = SiteSettingSerializer(setting, context={'request': request})
        return Response(serializer.data)


class PublicMenuView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        category_slug = request.query_params.get('category', '').strip()
        featured_param = request.query_params.get('featured', '').strip().lower()
        featured_only = featured_param in ('true', '1', 'yes')

        items_qs = MenuItem.objects.filter(is_available=True).order_by('order', 'name')
        if featured_only:
            items_qs = items_qs.filter(is_featured=True)

        categories_qs = Category.objects.filter(is_active=True).order_by('order', 'name')
        if category_slug:
            categories_qs = categories_qs.filter(slug=category_slug)

        categories_qs = categories_qs.prefetch_related(
            Prefetch('items', queryset=items_qs, to_attr='filtered_items')
        )

        categories = list(categories_qs)
        if featured_only:
            categories = [cat for cat in categories if cat.filtered_items]

        serializer = PublicCategoryMenuSerializer(
            categories,
            many=True,
            context={'request': request},
        )
        return Response(serializer.data)


class PublicTestimonialsView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = VideoTestimonialSerializer

    def get_queryset(self):
        return VideoTestimonial.objects.filter(is_featured=True).order_by('order', '-created_at')


class PublicReviewsView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'reviews'

    def get_throttles(self):
        if self.request.method == 'POST':
            return [ScopedRateThrottle()]
        return [AnonRateThrottle()]

    def get(self, request):
        maybe_sync_google_reviews_cached()
        setting = SiteSetting.get_solo()
        reviews_qs = GoogleReview.objects.filter(is_visible=True).order_by('-created_at')
        reviews = list(reviews_qs)
        serializer = GoogleReviewSerializer(reviews, many=True, context={'request': request})

        meta = get_cached_google_reviews_meta()
        cached_count = meta.get('user_rating_count')
        if isinstance(cached_count, int) and cached_count > len(reviews):
            total_count = cached_count
        else:
            total_count = len(reviews)

        if reviews:
            avg_local = round(sum(r.rating for r in reviews) / len(reviews), 1)
            average_rating = setting.google_rating if meta.get('rating') else avg_local
        else:
            average_rating = setting.google_rating

        place_id = get_google_place_id(setting)
        review_url = build_google_review_url(setting)

        return Response(
            {
                'average_rating': average_rating,
                'total_count': total_count,
                'google_rating': setting.google_rating,
                'google_review_url': review_url,
                'google_place_id': place_id,
                'reviews': serializer.data,
            }
        )

    def post(self, request):
        serializer = PublicReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        setting = SiteSetting.get_solo()
        return Response(
            {
                'message': 'Thank you for sharing your experience with Crown Sekuwa!',
                'review': GoogleReviewSerializer(review, context={'request': request}).data,
                'google_review_url': build_google_review_url(setting),
            },
            status=status.HTTP_201_CREATED,
        )


class PublicLoyaltyCheckView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'loyalty_check'

    def get(self, request):
        raw_phone = request.query_params.get('phone', '')
        phone = normalize_phone(raw_phone)
        if len(phone) < 7 or len(phone) > 15:
            return Response(
                {'detail': 'Please provide a valid phone number.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        member = LoyaltyMember.objects.filter(phone=phone).first()
        if not member:
            return Response(
                {
                    'found': False,
                    'name': '',
                    'visits': 0,
                    'target_visits': LOYALTY_TARGET_VISITS,
                    'visits_remaining': LOYALTY_TARGET_VISITS,
                    'reward_unlocked': False,
                    'reward_code': '',
                },
                status=status.HTTP_200_OK,
            )

        data = LoyaltyCheckSerializer(member).data
        data['found'] = True
        return Response(data)


class PublicLoyaltyClaimView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'loyalty_claim'

    def post(self, request):
        serializer = LoyaltyClaimSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        phone = serializer.validated_data['phone']
        normalized_phone = normalize_phone(phone)
        name = (serializer.validated_data['name'] or '').strip()
        reward_code = serializer.validated_data['reward_code']

        member = LoyaltyMember.objects.filter(
            phone=normalized_phone,
            reward_code=reward_code,
            reward_claimed=False,
        ).first()
        if not member or not member.reward_unlocked:
            return Response(
                {'detail': 'No unclaimed reward matches this phone number and reward code.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            send_whatsapp_loyalty_claim_alert(
                name=name,
                phone=phone,
                reward_code=reward_code,
            )
        except Exception:
            # Never throw 500 if external WhatsApp sidecar is offline/unconfigured.
            pass

        return Response(
            {
                'ok': True,
                'message': 'Reward claim sent successfully!',
            },
            status=status.HTTP_200_OK,
        )


class PublicOrderCreateView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'orders'

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        try:
            send_whatsapp_order_alert(order)
        except Exception:
            # Never fail checkout if external notification fails.
            pass

        return Response(
            {
                'id': order.id,
                'status': 'received',
                'message': "We've received your order and sent it straight to our kitchen!",
            },
            status=status.HTTP_201_CREATED,
        )


# ---------------------------------------------------------------------------
# Protected ADMIN endpoints (JWT IsAdminUser)
# ---------------------------------------------------------------------------


class AdminSiteSettingView(APIView):
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        setting = SiteSetting.get_solo()
        serializer = SiteSettingSerializer(setting, context={'request': request})
        return Response(serializer.data)

    def put(self, request):
        return self._update(request, partial=False)

    def patch(self, request):
        return self._update(request, partial=True)

    def _update(self, request, *, partial: bool):
        setting = SiteSetting.get_solo()
        serializer = SiteSettingSerializer(
            setting,
            data=request.data,
            partial=partial,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AdminCategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = CategorySerializer
    queryset = Category.objects.all().order_by('order', 'name')


class AdminMenuItemViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = MenuItemSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    queryset = MenuItem.objects.select_related('category').order_by('category__order', 'order', 'name')


class AdminTestimonialViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = VideoTestimonialSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    queryset = VideoTestimonial.objects.all().order_by('order', '-created_at')


class AdminOrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = OrderAdminSerializer
    queryset = Order.objects.all().order_by('-created_at')
    http_method_names = ['get', 'patch', 'put', 'delete', 'head', 'options']


class AdminReviewViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    serializer_class = GoogleReviewSerializer
    queryset = GoogleReview.objects.all().order_by('-created_at')

    @action(detail=False, methods=['post'], url_path='sync-google')
    def sync_google(self, request):
        result = sync_google_places_reviews()
        if not result.synced:
            payload = {
                'synced': False,
                'detail': result.detail,
            }
            if not result.configured:
                payload['configured'] = False
            return Response(payload, status=result.status_code)

        return Response(
            {
                'synced': True,
                'created': result.created,
                'updated': result.updated,
                'google_rating': result.google_rating,
                'detail': result.detail,
            }
        )


class AdminLoyaltyListView(generics.ListAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = LoyaltyMemberAdminSerializer

    def get_queryset(self):
        qs = LoyaltyMember.objects.all().order_by('-last_visit_at', '-created_at')
        query = (
            self.request.query_params.get('q')
            or self.request.query_params.get('search')
            or ''
        ).strip()
        if query:
            normalized = normalize_phone(query)
            filters = Q(name__icontains=query) | Q(phone__icontains=query)
            if normalized:
                filters |= Q(phone__icontains=normalized)
            qs = qs.filter(filters)
        return qs


class AdminLoyaltyStampView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        serializer = LoyaltyStampSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data['phone']
        name = serializer.validated_data['name'].strip()

        with transaction.atomic():
            member, created = LoyaltyMember.objects.select_for_update().get_or_create(
                phone=phone,
                defaults={'name': name},
            )

            if name and (created or not member.name):
                member.name = name

            if member.visits >= LOYALTY_TARGET_VISITS and not member.reward_claimed:
                return Response(
                    {
                        'detail': (
                            f'Reward code {member.reward_code} is already unlocked. '
                            'Redeem the reward before stamping again.'
                        ),
                        'member': LoyaltyMemberAdminSerializer(member).data,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if member.reward_claimed and member.visits >= LOYALTY_TARGET_VISITS:
                member.visits = 0
                member.reward_claimed = False
                member.reward_code = ''

            member.visits += 1
            member.total_lifetime_visits += 1
            member.last_visit_at = timezone.now()

            reward_just_unlocked = False
            if member.visits >= LOYALTY_TARGET_VISITS:
                member.visits = LOYALTY_TARGET_VISITS
                member.reward_code = generate_reward_code()
                member.reward_claimed = False
                reward_just_unlocked = True

            member.save()

        return Response(
            {
                'created': created,
                'reward_unlocked': reward_just_unlocked,
                'member': LoyaltyMemberAdminSerializer(member).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AdminLoyaltyRedeemView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk: int):
        with transaction.atomic():
            member = get_object_or_404(
                LoyaltyMember.objects.select_for_update(),
                pk=pk,
            )

            if not member.reward_unlocked:
                return Response(
                    {'detail': 'No active reward is ready to redeem for this member.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            redeemed_code = member.reward_code
            member.reward_claimed = True
            member.visits = 0
            member.save(update_fields=['reward_claimed', 'visits'])

        return Response(
            {
                'detail': f'Reward {redeemed_code} redeemed. Visit counter reset to 0/{LOYALTY_TARGET_VISITS}.',
                'redeemed_code': redeemed_code,
                'member': LoyaltyMemberAdminSerializer(member).data,
            }
        )
