
from rest_framework import serializers
from .models import MenuCategory, MenuItem


class MenuCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = MenuCategory
        fields = ["id", "name", "created_at"]
        read_only_fields = ["id", "created_at"]


class MenuItemSerializer(serializers.ModelSerializer):

    categoryName = serializers.CharField(
        source="category.name",
        read_only=True
    )

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "item",
            "category",
            "categoryName",
            "type",
            "price",
            "availability",
            "description",
            "image",
            "created_at",
            "updated_at"
        ]

        read_only_fields = [
            "id",
            "categoryName",
            "created_at",
            "updated_at"
        ]
