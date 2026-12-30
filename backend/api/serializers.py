from rest_framework import serializers

from .models import (
    Category,
    GoogleReview,
    LOYALTY_TARGET_VISITS,
    LoyaltyMember,
    MenuItem,
    Order,
    SiteSetting,
    VideoTestimonial,
    normalize_phone,
)


class SiteSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSetting
        fields = [
            'id',
            'restaurant_name',
            'tagline',
            'hero_headline',
            'hero_subtext',
            'hero_video',
            'hero_video_url',
            'logo',
            'whatsapp_number',
            'phone_display',
            'email',
            'address',
            'latitude',
            'longitude',
            'google_maps_url',
            'google_review_url',
            'google_place_id',
            'google_rating',
            'opening_hours',
            'about_story',
            'instagram_url',
            'facebook_url',
            'tiktok_url',
            'footer_text',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']


class MenuItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            'id',
            'category',
            'category_name',
            'category_slug',
            'name',
            'description',
            'price',
            'image',
            'is_veg',
            'is_available',
            'is_featured',
            'order',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'order', 'is_active']
        read_only_fields = ['id']


class PublicCategoryMenuSerializer(serializers.ModelSerializer):
    items = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'order', 'items']

    def get_items(self, obj: Category):
        items_qs = getattr(obj, 'filtered_items', None)
        if items_qs is None:
            items_qs = obj.items.filter(is_available=True)
        return MenuItemSerializer(items_qs, many=True, context=self.context).data


class VideoTestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = VideoTestimonial
        fields = [
            'id',
            'customer_name',
            'role_or_label',
            'video_file',
            'video_url',
            'thumbnail',
            'caption',
            'is_featured',
            'order',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class GoogleReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = GoogleReview
        fields = [
            'id',
            'author_name',
            'rating',
            'text',
            'relative_time',
            'profile_photo_url',
            'source',
            'is_visible',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class PublicReviewCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(max_length=1500)

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Please enter your name.')
        return cleaned

    def validate_comment(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError('Please write a brief review (at least 5 characters).')
        return cleaned

    def create(self, validated_data):
        return GoogleReview.objects.create(
            author_name=validated_data['name'],
            rating=validated_data['rating'],
            text=validated_data['comment'],
            relative_time='Just now',
            source=GoogleReview.SOURCE_WEBSITE,
            is_visible=True,
        )


class LoyaltyMemberAdminSerializer(serializers.ModelSerializer):
    visits_remaining = serializers.IntegerField(read_only=True)
    reward_unlocked = serializers.BooleanField(read_only=True)
    target_visits = serializers.SerializerMethodField()

    class Meta:
        model = LoyaltyMember
        fields = [
            'id',
            'phone',
            'name',
            'visits',
            'target_visits',
            'visits_remaining',
            'total_lifetime_visits',
            'reward_code',
            'reward_claimed',
            'reward_unlocked',
            'last_visit_at',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_target_visits(self, _obj: LoyaltyMember) -> int:
        return LOYALTY_TARGET_VISITS


class LoyaltyCheckSerializer(serializers.ModelSerializer):
    visits_remaining = serializers.IntegerField(read_only=True)
    reward_code = serializers.SerializerMethodField()
    reward_unlocked = serializers.BooleanField(read_only=True)
    target_visits = serializers.SerializerMethodField()

    class Meta:
        model = LoyaltyMember
        fields = [
            'name',
            'visits',
            'target_visits',
            'visits_remaining',
            'reward_unlocked',
            'reward_code',
        ]

    def get_reward_code(self, obj: LoyaltyMember) -> str:
        return obj.reward_code if obj.reward_unlocked else ''

    def get_target_visits(self, _obj: LoyaltyMember) -> int:
        return LOYALTY_TARGET_VISITS


class LoyaltyStampSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=20)
    name = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')

    def validate_phone(self, value: str) -> str:
        normalized = normalize_phone(value)
        if len(normalized) < 7 or len(normalized) > 15:
            raise serializers.ValidationError('Please enter a valid phone number.')
        return normalized


class LoyaltyClaimSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=30)
    name = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')
    reward_code = serializers.CharField(max_length=32)

    def validate_phone(self, value: str) -> str:
        normalized = normalize_phone(value)
        if len(normalized) < 7 or len(normalized) > 15:
            raise serializers.ValidationError('Please enter a valid phone number.')
        return value.strip()

    def validate_reward_code(self, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned:
            raise serializers.ValidationError('Reward code is required.')
        return cleaned


class OrderItemInputSerializer(serializers.Serializer):
    id = serializers.IntegerField(min_value=1)
    name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    price = serializers.IntegerField(min_value=0, required=False)
    quantity = serializers.IntegerField(min_value=1, max_value=99)


class OrderCreateSerializer(serializers.ModelSerializer):
    items = OrderItemInputSerializer(many=True)
    order_type = serializers.CharField(max_length=16, default=Order.ORDER_TYPE_DELIVERY)

    class Meta:
        model = Order
        fields = [
            'id',
            'customer_name',
            'customer_phone',
            'order_type',
            'address',
            'notes',
            'items',
            'total_amount',
            'status',
            'created_at',
        ]
        read_only_fields = ['id', 'total_amount', 'status', 'created_at']

    def validate_customer_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Please enter your name.')
        return cleaned

    def validate_customer_phone(self, value: str) -> str:
        digits = normalize_phone(value)
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError('Please enter a valid phone number.')
        return value.strip()

    def validate_order_type(self, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in (Order.ORDER_TYPE_DELIVERY, Order.ORDER_TYPE_PICKUP):
            raise serializers.ValidationError('Order type must be delivery or pickup.')
        return normalized

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('Add at least one dish to your order.')

        item_ids = [item['id'] for item in value]
        db_items = {
            menu_item.id: menu_item
            for menu_item in MenuItem.objects.filter(id__in=item_ids)
        }

        normalized_items = []
        for raw_item in value:
            item_id = raw_item['id']
            menu_item = db_items.get(item_id)
            if menu_item is None:
                raise serializers.ValidationError(
                    f'Menu item #{item_id} was not found.'
                )
            if not menu_item.is_available:
                raise serializers.ValidationError(
                    f'"{menu_item.name}" is currently unavailable.'
                )
            normalized_items.append(
                {
                    'id': menu_item.id,
                    'name': menu_item.name,
                    'price': int(menu_item.price),
                    'quantity': int(raw_item['quantity']),
                }
            )
        return normalized_items

    def validate(self, attrs):
        order_type = attrs.get('order_type', Order.ORDER_TYPE_DELIVERY)
        address = (attrs.get('address') or '').strip()
        if order_type == Order.ORDER_TYPE_DELIVERY and not address:
            raise serializers.ValidationError(
                {'address': 'Please enter your delivery address.'}
            )
        attrs['address'] = address
        attrs['notes'] = (attrs.get('notes') or '').strip()
        return attrs

    def create(self, validated_data):
        items = validated_data.get('items', [])
        computed_total = sum(
            int(item['price']) * int(item['quantity']) for item in items
        )
        return Order.objects.create(
            total_amount=computed_total,
            status=Order.STATUS_RECEIVED,
            **validated_data,
        )


class OrderAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = [
            'id',
            'customer_name',
            'customer_phone',
            'order_type',
            'address',
            'notes',
            'items',
            'total_amount',
            'status',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'customer_name',
            'customer_phone',
            'order_type',
            'address',
            'notes',
            'items',
            'total_amount',
            'created_at',
        ]
