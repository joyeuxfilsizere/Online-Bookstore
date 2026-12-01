from django.urls import path

from . import views

urlpatterns = [
    path("categories/", views.CategoryListView.as_view(), name="category-list"),
    path("categories/<int:pk>/", views.CategoryDetailView.as_view(), name="category-detail"),
    path("books/", views.BookListView.as_view(), name="book-list"),
    path("books/best-sellers/", views.BestSellingBooksView.as_view(), name="book-best-sellers"),
    path("books/<int:pk>/", views.BookDetailView.as_view(), name="book-detail"),
    path("book-covers/", views.BookCoverUploadView.as_view(), name="book-cover-upload"),
    path("profile/", views.ProfileView.as_view(), name="profile"),
    path("cart/", views.CartView.as_view(), name="cart"),
    path("cart/items/", views.CartItemCreateView.as_view(), name="cart-item-create"),
    path(
        "cart/items/<int:pk>/",
        views.CartItemDetailView.as_view(),
        name="cart-item-detail",
    ),
    path("checkout/", views.CheckoutView.as_view(), name="checkout"),
    path("orders/", views.OrderListView.as_view(), name="order-list"),
    path("orders/<int:pk>/", views.OrderDetailView.as_view(), name="order-detail"),
    path("admin/analytics/", views.AdminAnalyticsView.as_view(), name="admin-analytics"),
]
