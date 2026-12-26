
from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):

    menuItemId = serializers.IntegerField(
        source="menu_item.id",
        read_only=True
    )

    lineTotal = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
        source="line_total"
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "menuItemId",
            "name",
            "price",
            "quantity",
            "lineTotal",
        ]


class OrderStatusHistorySerializer(serializers.ModelSerializer):

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True
    )

    updatedBy = serializers.SerializerMethodField()

    class Meta:
        model = OrderStatusHistory
        fields = [
            "status",
            "updatedAt",
            "updatedBy",
            "note",
        ]

    def get_updatedBy(self, obj):
        if not obj.updated_by:
            return {
                "name": "System",
                "email": "",
                "role": "system",
            }

        return {
            "name": obj.updated_by.name,
            "email": obj.updated_by.email,
            "role": obj.updated_by.role,
        }


class OrderSerializer(serializers.ModelSerializer):

    id = serializers.CharField(
        source="order_number",
        read_only=True
    )

    type = serializers.CharField(
        source="order_type",
        read_only=True
    )

    tableId = serializers.IntegerField(
        source="table.id",
        read_only=True,
        allow_null=True
    )

    tableNumber = serializers.CharField(
        source="table.table_number",
        read_only=True,
        allow_null=True
    )

    table = serializers.CharField(
        source="table.table_number",
        read_only=True,
        allow_null=True
    )

    itemCount = serializers.IntegerField(
        source="item_count",
        read_only=True
    )

    paymentMethod = serializers.CharField(
        source="payment_method",
        read_only=True
    )

    deliveryAddress = serializers.CharField(
        source="delivery_address",
        read_only=True
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True
    )

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True
    )

    completedAt = serializers.DateTimeField(
        source="completed_at",
        read_only=True,
        allow_null=True
    )

    cancelledAt = serializers.DateTimeField(
        source="cancelled_at",
        read_only=True,
        allow_null=True
    )

    createdBy = serializers.SerializerMethodField()

    cancelledBy = serializers.SerializerMethodField()

    items = OrderItemSerializer(many=True, read_only=True)

    statusHistory = OrderStatusHistorySerializer(
        source="status_history",
        many=True,
        read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "items",
            "item_count",
            "itemCount",
            "subtotal",
            "total",
            "status",
            "type",
            "table",
            "tableId",
            "tableNumber",
            "payment",
            "paymentMethod",
            "customer",
            "phone",
            "deliveryAddress",
            "createdBy",
            "cancelledBy",
            "statusHistory",
            "createdAt",
            "updatedAt",
            "completedAt",
            "cancelledAt",
        ]

    def get_createdBy(self, obj):
        return {
            "name": obj.created_by.name,
            "email": obj.created_by.email,
        }

    def get_cancelledBy(self, obj):
        if not obj.cancelled_by:
            return None

        return {
            "name": obj.cancelled_by.name,
            "email": obj.cancelled_by.email,
        }
