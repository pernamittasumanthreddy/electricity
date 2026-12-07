from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User, UserNotification, UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "organization",
            "facility_name",
            "phone",
            "timezone",
            "alert_threshold_pct",
            "monthly_budget_limit",
            "updated_at",
        ]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_active",
            "date_joined",
            "profile",
        ]
        read_only_fields = ["id", "date_joined"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    organization = serializers.CharField(required=False, allow_blank=True, default="Smart Facility")
    facility_name = serializers.CharField(required=False, allow_blank=True, default="Main Meter")

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "first_name",
            "last_name",
            "role",
            "organization",
            "facility_name",
        ]

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def validate_role(self, value: str) -> str:
        # Public registration permits USER or ANALYST; ADMIN must be granted by an existing admin
        if value == User.Role.ADMIN:
            return User.Role.USER
        return value

    def create(self, validated_data: dict) -> User:
        org = validated_data.pop("organization", "Smart Facility")
        facility = validated_data.pop("facility_name", "Main Meter")
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        UserProfile.objects.create(user=user, organization=org, facility_name=facility)
        UserNotification.objects.create(
            user=user,
            title="Welcome to Smart Energy Intelligence",
            message="Your account is active. Explore live demand analytics, forecasts, and tariff savings.",
            level=UserNotification.Level.SUCCESS,
            category="ONBOARDING",
        )
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs: dict) -> dict:
        identifier = attrs.get("username", "").strip()
        password = attrs.get("password", "")

        # Allow login by username OR email
        lookup_username = identifier
        if "@" in identifier:
            matched = User.objects.filter(email__iexact=identifier).first()
            if matched:
                lookup_username = matched.username

        user = authenticate(username=lookup_username, password=password)
        if not user:
            raise serializers.ValidationError("Invalid credentials. Check username/email and password.")
        if not user.is_active:
            raise serializers.ValidationError("This account has been deactivated.")
        attrs["user"] = user
        return attrs


class UserNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserNotification
        fields = ["id", "title", "message", "level", "category", "is_read", "created_at"]
