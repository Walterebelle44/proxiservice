from rest_framework.permissions import SAFE_METHODS, BasePermission


class RolePermission(BasePermission):
    role = None

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == self.role


class IsClient(RolePermission):
    role = "CLIENT"
    message = "Réservé aux clients."


class IsArtisan(RolePermission):
    role = "ARTISAN"
    message = "Réservé aux artisans."


class IsAdmin(RolePermission):
    role = "ADMIN"
    message = "Réservé aux administrateurs."


class IsAdminOrReadOnly(IsAdmin):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or super().has_permission(request, view)
