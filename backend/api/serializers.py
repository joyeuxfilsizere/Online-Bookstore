from rest_framework import serializers

from .models import Book, Cart, CartItem, Category, Order, OrderItem, Profile


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            "id",
            "supabase_user_id",
            "full_name",
            "role",
            "phone",
            "address",
            "created_at",
        ]
        read_only_fields = ["id", "supabase_user_id", "role", "created_at"]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class BookSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        source="category",
        queryset=Category.objects.all(),
        write_only=True,
    )

    class Meta:
        model = Book
        fields = [
            "id",
            "category",
            "category_id",
            "title",
            "author",
            "price",
            "cover_url",
            "stock",
            "description",
            "isbn",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class CartItemSerializer(serializers.ModelSerializer):
    book = BookSerializer(read_only=True)
    book_id = serializers.PrimaryKeyRelatedField(
        source="book",
        queryset=Book.objects.filter(is_active=True),
        write_only=True,
    )

    class Meta:
        model = CartItem
        fields = ["id", "book", "book_id", "qty"]

    def validate_qty(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ["id", "supabase_user_id", "items", "created_at", "updated_at"]
        read_only_fields = ["id", "supabase_user_id", "created_at", "updated_at"]


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "book",
            "title_snapshot",
            "author_snapshot",
            "price_snapshot",
            "qty",
        ]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "supabase_user_id",
            "total",
            "status",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "supabase_user_id",
            "total",
            "status",
            "items",
            "created_at",
            "updated_at",
        ]


class OrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["id", "status", "updated_at"]
        read_only_fields = ["id", "updated_at"]

    def validate_status(self, value):
        if value not in dict(Order.Status.choices):
            raise serializers.ValidationError("Invalid order status.")
        return value
