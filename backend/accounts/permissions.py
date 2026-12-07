from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allows access only to authenticated users with ADMIN role or Django superuser."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role == "ADMIN" or user.is_superuser)
        )


class IsAnalystOrAdmin(BasePermission):
    """Allows access to Energy Analysts and Administrators."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role in ("ADMIN", "ANALYST") or user.is_superuser)
        )
