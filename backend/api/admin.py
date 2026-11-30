from django.contrib import admin
from .models import Profile, Category, Book, Cart, CartItem, Order, OrderItem


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "price", "stock", "is_active")
    list_filter = ("category", "is_active")
    search_fields = ("title", "author", "isbn")


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("supabase_user_id", "full_name", "role")
    list_filter = ("role",)


admin.site.register(Cart)
admin.site.register(CartItem)
admin.site.register(Order)
admin.site.register(OrderItem)

# Register your models here.
