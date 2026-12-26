from rest_framework import serializers


from .models import RestaurantTable, TableReservation


class RestaurantTableSerializer(serializers.ModelSerializer):

    tableNumber = serializers.CharField(
        source="table_number"
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True
    )

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True
    )

    class Meta:
        model = RestaurantTable
        fields = [
            "id",
            "tableNumber",
            "capacity",
            "status",
            "createdAt",
            "updatedAt",
        ]
        read_only_fields = [
            "id",
            "createdAt",
            "updatedAt",
        ]

    def validate_capacity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Capacity must be greater than zero."
            )
        return value

    def validate_tableNumber(self, value):
        value = value.strip()

        queryset = RestaurantTable.objects.filter(
            table_number__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This table number already exists."
            )

        return value




class TableReservationSerializer(serializers.ModelSerializer):

    tableNumber = serializers.CharField(
        source="table.table_number",
        read_only=True
    )

    expiresAt = serializers.DateTimeField(
        source="expires_at",
        read_only=True
    )

    class Meta:
        model = TableReservation
        fields = [
            "id",
            "table",
            "tableNumber",
            "status",
            "reserved_at",
            "expiresAt",
        ]
        read_only_fields = fields