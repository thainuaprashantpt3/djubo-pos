
import uuid

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import User


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        min_length=6
    )

    def validate_email(self, value):
        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=uuid.uuid4().hex,
            name=validated_data["name"].strip(),
            email=validated_data["email"],
            password=validated_data["password"],
            role=User.Role.USER
        )

        return user


def to_representation(self, instance):
    return {
        "success": True,
        "message": "Account created successfully.",
        "user": {
            "id": instance.id,
            "name": instance.get_full_name(),
            "email": instance.email,
            "role": instance.role
        }
    }




class AdminRegisterSerializer(serializers.Serializer):

    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        min_length=6
    )

    def validate_email(self, value):
        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=uuid.uuid4().hex,
            name=validated_data["name"].strip(),
            email=validated_data["email"],
            password=validated_data["password"],
            role=User.Role.ADMIN
        )

        return user



class EmailLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        password = attrs["password"]

        user = User.objects.filter(email__iexact=email).first()

        if not user or not user.check_password(password):
            raise serializers.ValidationError(
                {"detail": "Invalid email or password."}
            )

        if not user.is_active:
            raise serializers.ValidationError(
                {"detail": "This account is inactive."}
            )

        refresh = RefreshToken.for_user(user)

        return {
            "user": user,
            "refresh": str(refresh),
            "access": str(refresh.access_token)
        }


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()

    def validate_refresh(self, value):
        try:
            self.refresh_token = RefreshToken(value)
        except TokenError:
            raise serializers.ValidationError(
                "Invalid or already blacklisted refresh token."
            )

        return value

    def save(self, **kwargs):
        self.refresh_token.blacklist()




