from decimal import Decimal
from django.db.models import Count, Sum

from django.db import transaction
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Book, Cart, CartItem, Category, Order, OrderItem, Profile
from .permissions import IsAdminUser, IsAuthenticatedUser
from .storage import upload_book_cover
from .serializers import (
    BookSerializer,
    CartItemSerializer,
    CartSerializer,
    CategorySerializer,
    OrderSerializer,
    ProfileSerializer,
    OrderStatusSerializer,
)


class CategoryListView(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return []
        return [IsAdminUser()]


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminUser]


class BookListView(generics.ListCreateAPIView):
    serializer_class = BookSerializer

    def get_queryset(self):
        queryset = Book.objects.filter(is_active=True).select_related("category")
        if getattr(self.request.user, "role", None) == "admin":
            queryset = Book.objects.all().select_related("category")

        search = self.request.query_params.get("search")
        category = self.request.query_params.get("category")
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(author__icontains=search)
                | Q(isbn__icontains=search)
            )
        if category:
            if category.isdecimal():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(category__slug=category)
        return queryset

    def get_permissions(self):
        if self.request.method == "GET":
            return []
        return [IsAdminUser()]


class BookDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = BookSerializer
    queryset = Book.objects.select_related("category")

    def get_permissions(self):
        if self.request.method == "GET":
            return []
        return [IsAdminUser()]

    def perform_destroy(self, instance):
        if OrderItem.objects.filter(book=instance).exists():
            instance.is_active = False
            instance.save(update_fields=["is_active"])
        else:
            instance.delete()


class BestSellingBooksView(APIView):
    permission_classes = []

    def get(self, request):
        sales_statuses = [
            Order.Status.PAID,
            Order.Status.PROCESSING,
            Order.Status.SHIPPED,
            Order.Status.COMPLETED,
        ]
        books = (
            Book.objects.filter(
                is_active=True,
                order_items__order__status__in=sales_statuses,
            )
            .select_related("category")
            .annotate(sales_count=Sum("order_items__qty"))
            .order_by("-sales_count", "title")[:8]
        )
        return Response(BookSerializer(books, many=True).data)


class BookCoverUploadView(APIView):
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser]

    def post(self, request):
        uploaded_file = request.FILES.get("file")
        if uploaded_file is None:
            return Response(
                {"file": ["Choose a cover image to upload."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cover_url = upload_book_cover(uploaded_file)
        return Response({"cover_url": cover_url}, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = ProfileSerializer

    def get_object(self):
        profile, _ = Profile.objects.get_or_create(
            supabase_user_id=self.request.user.supabase_user_id,
        )
        return profile


class CartView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = CartSerializer

    def get_object(self):
        cart, _ = Cart.objects.get_or_create(
            supabase_user_id=self.request.user.supabase_user_id
        )
        return cart


class CartItemCreateView(generics.CreateAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = CartItemSerializer

    def perform_create(self, serializer):
        cart, _ = Cart.objects.get_or_create(
            supabase_user_id=self.request.user.supabase_user_id
        )
        book = serializer.validated_data["book"]
        qty = serializer.validated_data["qty"]
        existing = CartItem.objects.filter(cart=cart, book=book).first()
        if existing:
            total_qty = existing.qty + qty
            if total_qty > book.stock:
                raise ValueError("Requested quantity exceeds available stock.")
            existing.qty = total_qty
            existing.save(update_fields=["qty"])
            serializer.instance = existing
        else:
            if qty > book.stock:
                raise ValueError("Requested quantity exceeds available stock.")
            serializer.save(cart=cart)

    def create(self, request, *args, **kwargs):
        try:
            return super().create(request, *args, **kwargs)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = CartItemSerializer

    def get_queryset(self):
        return CartItem.objects.filter(
            cart__supabase_user_id=self.request.user.supabase_user_id
        ).select_related("book")

    def perform_update(self, serializer):
        item = serializer.instance
        qty = serializer.validated_data.get("qty", item.qty)
        if qty > item.book.stock:
            raise ValueError("Requested quantity exceeds available stock.")
        serializer.save()

    def update(self, request, *args, **kwargs):
        try:
            return super().update(request, *args, **kwargs)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class CheckoutView(APIView):
    permission_classes = [IsAuthenticatedUser]

    @transaction.atomic
    def post(self, request):
        try:
            cart = Cart.objects.select_for_update().get(
                supabase_user_id=request.user.supabase_user_id
            )
        except Cart.DoesNotExist:
            return Response(
                {"detail": "Cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart_items = list(
            CartItem.objects.select_related("book")
            .select_for_update()
            .filter(cart=cart)
        )
        if not cart_items:
            return Response(
                {"detail": "Cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        book_ids = [item.book_id for item in cart_items]
        locked_books = {
            book.id: book
            for book in Book.objects.select_for_update().filter(id__in=book_ids)
        }

        total = Decimal("0")
        for item in cart_items:
            book = locked_books[item.book_id]
            if not book.is_active:
                return Response(
                    {"detail": f"{book.title} is no longer available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if item.qty > book.stock:
                return Response(
                    {"detail": f"Only {book.stock} units of {book.title} are available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            total += book.price * item.qty

        order = Order.objects.create(
            supabase_user_id=request.user.supabase_user_id,
            total=total,
            status=Order.Status.PENDING,
        )

        for item in cart_items:
            book = locked_books[item.book_id]
            OrderItem.objects.create(
                order=order,
                book=book,
                title_snapshot=book.title,
                author_snapshot=book.author,
                price_snapshot=book.price,
                qty=item.qty,
            )
            book.stock -= item.qty
            book.save(update_fields=["stock"])

        cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(generics.ListAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = OrderSerializer

    def get_queryset(self):
        if getattr(self.request.user, "role", None) == "admin":
            return Order.objects.prefetch_related("items")
        return Order.objects.filter(
            supabase_user_id=self.request.user.supabase_user_id
        ).prefetch_related("items")


class OrderDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticatedUser]
    serializer_class = OrderSerializer

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return OrderStatusSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.request.method in ("PATCH", "PUT"):
            return [IsAdminUser()]
        return [IsAuthenticatedUser()]

    def get_queryset(self):
        queryset = Order.objects.prefetch_related("items")
        if getattr(self.request.user, "role", None) == "admin":
            return queryset
        return queryset.filter(supabase_user_id=self.request.user.supabase_user_id)


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        order_totals = Order.objects.aggregate(
            revenue=Sum("total"),
            order_count=Count("id"),
        )
        status_counts = list(
            Order.objects.values("status")
            .annotate(count=Count("id"))
            .order_by("status")
        )
        low_stock = list(
            Book.objects.filter(is_active=True, stock__lte=5)
            .select_related("category")
            .values("id", "title", "stock", "category__name")
            .order_by("stock", "title")
        )

        return Response(
            {
                "revenue": order_totals["revenue"] or Decimal("0"),
                "order_count": order_totals["order_count"],
                "status_counts": status_counts,
                "low_stock": low_stock,
                "book_count": Book.objects.count(),
                "category_count": Category.objects.count(),
            }
        )
