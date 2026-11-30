import uuid
from decimal import Decimal

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .authentication import SupabaseUser
from .models import Book, Cart, CartItem, Category, Order, OrderItem, Profile


class BookStoreApiTests(APITestCase):
    def setUp(self):
        self.user_id = uuid.uuid4()
        self.profile = Profile.objects.create(
            supabase_user_id=self.user_id,
            role=Profile.Role.CUSTOMER,
        )
        self.user = SupabaseUser(
            supabase_user_id=str(self.user_id),
            profile=self.profile,
        )
        self.category = Category.objects.create(name="Fiction", slug="fiction")
        self.book = Book.objects.create(
            category=self.category,
            title="Test Book",
            author="Test Author",
            price=Decimal("25.00"),
            stock=5,
            isbn="123456789",
        )

    def test_catalog_is_public_and_searches_titles(self):
        response = self.client.get(
            reverse("book-list"),
            {"search": "Test"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "Test Book")

    def test_catalog_filters_category_by_slug_and_id(self):
        slug_response = self.client.get(reverse("book-list"), {"category": "fiction"})
        id_response = self.client.get(
            reverse("book-list"),
            {"category": str(self.category.id)},
        )

        self.assertEqual(slug_response.status_code, status.HTTP_200_OK)
        self.assertEqual(slug_response.data["count"], 1)
        self.assertEqual(id_response.status_code, status.HTTP_200_OK)
        self.assertEqual(id_response.data["count"], 1)

    def test_cart_checkout_reduces_stock_and_preserves_price(self):
        self.client.force_authenticate(user=self.user)
        cart = Cart.objects.create(supabase_user_id=self.user_id)
        CartItem.objects.create(cart=cart, book=self.book, qty=2)

        checkout = self.client.post(reverse("checkout"))

        self.assertEqual(checkout.status_code, status.HTTP_201_CREATED)
        self.book.refresh_from_db()
        self.assertEqual(self.book.stock, 3)
        order = Order.objects.get(pk=checkout.data["id"])
        item = OrderItem.objects.get(order=order)
        self.assertEqual(order.total, Decimal("50.00"))
        self.assertEqual(item.price_snapshot, Decimal("25.00"))
        self.assertFalse(cart.items.exists())

    def test_checkout_rejects_quantity_over_stock(self):
        self.client.force_authenticate(user=self.user)
        cart = Cart.objects.create(supabase_user_id=self.user_id)
        CartItem.objects.create(cart=cart, book=self.book, qty=6)

        response = self.client.post(reverse("checkout"))

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.book.refresh_from_db()
        self.assertEqual(self.book.stock, 5)

    def test_customer_cannot_access_admin_analytics(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(reverse("admin-analytics"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_update_order_status_and_view_analytics(self):
        admin_profile = Profile.objects.create(
            supabase_user_id=uuid.uuid4(),
            role=Profile.Role.ADMIN,
        )
        admin = SupabaseUser(
            supabase_user_id=str(admin_profile.supabase_user_id),
            profile=admin_profile,
        )
        order = Order.objects.create(
            supabase_user_id=self.user_id,
            total=Decimal("25.00"),
            status=Order.Status.PENDING,
        )
        self.client.force_authenticate(user=admin)

        updated = self.client.patch(
            reverse("order-detail", args=[order.id]),
            {"status": Order.Status.SHIPPED},
            format="json",
        )
        analytics = self.client.get(reverse("admin-analytics"))

        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.data["status"], Order.Status.SHIPPED)
        self.assertEqual(analytics.status_code, status.HTTP_200_OK)
        self.assertEqual(analytics.data["order_count"], 1)

    def test_admin_can_create_category_and_book(self):
        admin_profile = Profile.objects.create(
            supabase_user_id=uuid.uuid4(),
            role=Profile.Role.ADMIN,
        )
        admin = SupabaseUser(
            supabase_user_id=str(admin_profile.supabase_user_id),
            profile=admin_profile,
        )
        self.client.force_authenticate(user=admin)

        category = self.client.post(
            reverse("category-list"),
            {"name": "History", "slug": "history"},
            format="json",
        )
        book = self.client.post(
            reverse("book-list"),
            {
                "category_id": category.data["id"],
                "title": "History Book",
                "author": "Author",
                "price": "30.00",
                "stock": 4,
                "description": "A history book.",
                "isbn": "history-isbn",
                "cover_url": "/images/book-placeholder.svg",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(category.status_code, status.HTTP_201_CREATED)
        self.assertEqual(book.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Book.objects.get(pk=book.data["id"]).stock, 4)
