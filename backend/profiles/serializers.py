from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

from .models import UserProfile

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):

    name = serializers.CharField(
        source="user.name",
        max_length=150
    )

    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    class Meta:
        model = UserProfile
        fields = [
            "name",
            "email",
            "phone",
            "address"
        ]

    def update(self, instance, validated_data):

        user_data = validated_data.pop("user", {})
        name = user_data.get("name")

        if name is not None:
            instance.user.name = name.strip()
            instance.user.save(update_fields=["name"])

        instance.address = validated_data.get(
            "address",
            instance.address
        )

        instance.save()

        return instance


class ChangePasswordSerializer(serializers.Serializer):

    current_password = serializers.CharField(
        write_only=True
    )

    new_password = serializers.CharField(
        write_only=True
    )

    confirm_password = serializers.CharField(
        write_only=True
    )


def validate(self, attrs):
    user = self.context["request"].user

    if not user.check_password(attrs["current_password"]):
        raise serializers.ValidationError({
            "current_password": "Current password is incorrect."
        })

    if attrs["new_password"] != attrs["confirm_password"]:
        raise serializers.ValidationError({
            "confirm_password": "New passwords do not match."
        })

    if attrs["current_password"] == attrs["new_password"]:
        raise serializers.ValidationError({
            "new_password": "New password must be different from current password."
        })

    validate_password(attrs["new_password"], user)

    return attrs