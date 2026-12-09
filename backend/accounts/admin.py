from django.contrib import admin

from .models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("phone", "first_name", "last_name", "role", "is_active")
    list_filter = ("role", "is_active")
    search_fields = ("phone", "first_name", "last_name", "email")
    exclude = ("password",)
