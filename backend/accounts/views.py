from django.contrib.auth.password_validation import validate_password
from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import PasswordResetToken, User, UserNotification, UserProfile
from .permissions import IsAdminRole
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    UserNotificationSerializer,
    UserProfileSerializer,
    UserSerializer,
)


def _tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = _tokens_for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        UserProfile.objects.get_or_create(user=user)
        tokens = _tokens_for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = (request.data.get("email") or "").strip()
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            # Avoid leaking user existence in production while still returning a clean response
            return Response(
                {
                    "detail": "If an account matches this email, a reset token has been generated.",
                },
                status=status.HTTP_200_OK,
            )

        reset = PasswordResetToken.objects.create(user=user)
        return Response(
            {
                "detail": "Password reset token generated. Use the token below to set a new password.",
                "reset_token": str(reset.token),
                "expires_at": reset.expires_at.isoformat(),
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token_str = (request.data.get("token") or "").strip()
        new_password = request.data.get("new_password") or ""
        if not token_str or not new_password:
            return Response(
                {"detail": "Reset token and new_password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reset = PasswordResetToken.objects.filter(token=token_str).first()
        if not reset or not reset.is_valid:
            return Response(
                {"detail": "Invalid or expired password reset token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        validate_password(new_password, user=reset.user)
        reset.user.set_password(new_password)
        reset.user.save()
        reset.is_used = True
        reset.save()
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        UserProfile.objects.get_or_create(user=request.user)
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        user = request.user
        profile, _ = UserProfile.objects.get_or_create(user=user)

        for field in ("first_name", "last_name", "email"):
            if field in request.data:
                setattr(user, field, request.data[field])
        user.save()

        profile_data = request.data.get("profile", request.data)
        p_serializer = UserProfileSerializer(profile, data=profile_data, partial=True)
        p_serializer.is_valid(raise_exception=True)
        p_serializer.save()

        return Response(UserSerializer(user).data)


class NotificationListView(generics.ListAPIView):
    serializer_class = UserNotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserNotification.objects.filter(
            Q(user=self.request.user) | Q(user__isnull=True)
        )


class NotificationMarkReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk=None):
        qs = UserNotification.objects.filter(Q(user=request.user) | Q(user__isnull=True))
        if pk:
            notif = qs.filter(pk=pk).first()
            if not notif:
                return Response({"detail": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)
            notif.is_read = True
            notif.save()
        else:
            qs.update(is_read=True)
        return Response({"detail": "Marked as read."})


class AdminUserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    queryset = User.objects.select_related("profile").all()


class AdminUserUpdateView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, pk: int):
        target = User.objects.filter(pk=pk).first()
        if not target:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        role = request.data.get("role")
        if role in (User.Role.ADMIN, User.Role.ANALYST, User.Role.USER):
            target.role = role

        if "is_active" in request.data:
            if target.id == request.user.id and not bool(request.data["is_active"]):
                return Response(
                    {"detail": "You cannot deactivate your own admin account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            target.is_active = bool(request.data["is_active"])

        target.save()
        return Response(UserSerializer(target).data)
