from django.utils.translation import gettext_lazy as _
from rest_framework.permissions import SAFE_METHODS, BasePermission


class RolePermission(BasePermission):
    role = None

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == self.role


class IsClient(RolePermission):
    role = "CLIENT"
    message = _("Réservé aux clients.")


class IsArtisan(RolePermission):
    role = "ARTISAN"
    message = _("Réservé aux artisans.")


class IsAdmin(RolePermission):
    role = "ADMIN"
    message = _("Réservé aux administrateurs.")


class IsAdminOrReadOnly(IsAdmin):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or super().has_permission(request, view)
