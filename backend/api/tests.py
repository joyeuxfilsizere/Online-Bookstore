import os
import uuid
from decimal import Decimal
from io import BytesIO
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from .authentication import SupabaseUser
from .models import Book, Cart, CartItem, Category, Order, OrderItem, Profile
from .storage import upload_book_cover


def make_png_cover():
    image = BytesIO()
    Image.new("RGB", (2, 2), color="white").save(image, format="PNG")
    return SimpleUploadedFile(
        "cover.png",
        image.getvalue(),
        content_type="image/png",
    )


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

    def test_best_sellers_rank_eligible_sales_and_exclude_other_statuses(self):
        runner_up = Book.objects.create(
            category=self.category,
            title="Runner Up",
            author="Test Author",
            price=Decimal("18.00"),
            stock=8,
        )
        inactive_book = Book.objects.create(
            category=self.category,
            title="Inactive Book",
            author="Test Author",
            price=Decimal("12.00"),
            stock=0,
            is_active=False,
        )

        def record_order_item(book, order_status, qty):
            order = Order.objects.create(
                supabase_user_id=self.user_id,
                total=book.price * qty,
                status=order_status,
            )
            OrderItem.objects.create(
                order=order,
                book=book,
                title_snapshot=book.title,
                author_snapshot=book.author,
                price_snapshot=book.price,
                qty=qty,
            )

        record_order_item(self.book, Order.Status.PAID, 2)
        record_order_item(self.book, Order.Status.SHIPPED, 3)
        record_order_item(self.book, Order.Status.CANCELLED, 100)
        record_order_item(runner_up, Order.Status.PROCESSING, 4)
        record_order_item(runner_up, Order.Status.PENDING, 100)
        record_order_item(inactive_book, Order.Status.COMPLETED, 500)

        response = self.client.get(reverse("book-best-sellers"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [book["title"] for book in response.data],
            ["Test Book", "Runner Up"],
        )

    def test_best_sellers_are_empty_without_eligible_sales(self):
        response = self.client.get(reverse("book-best-sellers"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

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

    def test_customer_cannot_upload_book_cover(self):
        self.client.force_authenticate(user=self.user)

        with patch("api.views.upload_book_cover") as upload:
            response = self.client.post(
                reverse("book-cover-upload"),
                {"file": make_png_cover()},
                format="multipart",
            )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        upload.assert_not_called()

    def test_admin_can_upload_book_cover(self):
        admin_profile = Profile.objects.create(
            supabase_user_id=uuid.uuid4(),
            role=Profile.Role.ADMIN,
        )
        admin = SupabaseUser(
            supabase_user_id=str(admin_profile.supabase_user_id),
            profile=admin_profile,
        )
        self.client.force_authenticate(user=admin)

        with patch(
            "api.views.upload_book_cover",
            return_value="https://example.supabase.co/storage/v1/object/public/book-covers/covers/test.png",
        ) as upload:
            response = self.client.post(
                reverse("book-cover-upload"),
                {"file": make_png_cover()},
                format="multipart",
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            response.data["cover_url"],
            "https://example.supabase.co/storage/v1/object/public/book-covers/covers/test.png",
        )
        upload.assert_called_once()

    def test_cover_upload_rejects_non_images(self):
        admin_profile = Profile.objects.create(
            supabase_user_id=uuid.uuid4(),
            role=Profile.Role.ADMIN,
        )
        admin = SupabaseUser(
            supabase_user_id=str(admin_profile.supabase_user_id),
            profile=admin_profile,
        )
        self.client.force_authenticate(user=admin)

        response = self.client.post(
            reverse("book-cover-upload"),
            {
                "file": SimpleUploadedFile(
                    "not-a-cover.png",
                    b"not an image",
                    content_type="image/png",
                )
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)

    def test_book_cover_is_uploaded_to_configured_supabase_bucket(self):
        config = {
            "SUPABASE_URL": "https://project.supabase.co",
            "SUPABASE_SERVICE_ROLE_KEY": "server-only-test-key",
            "SUPABASE_STORAGE_BUCKET": "book-covers",
        }
        with (
            patch.dict(os.environ, config),
            patch("api.storage.urlopen") as urlopen_mock,
        ):
            urlopen_mock.return_value.__enter__.return_value.read.return_value = b"{}"
            cover_url = upload_book_cover(make_png_cover())

        request = urlopen_mock.call_args.args[0]
        object_path = request.full_url.split("/storage/v1/object/", 1)[1]
        self.assertRegex(
            object_path,
            r"^book-covers/covers/[a-f0-9]{32}\.png$",
        )
        self.assertTrue(
            cover_url.endswith(f"/storage/v1/object/public/{object_path}")
        )
        self.assertEqual(
            request.get_header("Authorization"),
            "Bearer server-only-test-key",
        )
        self.assertEqual(request.get_header("Content-type"), "image/png")
