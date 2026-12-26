from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import RestaurantTable, TableReservation
from .serializers import (
    RestaurantTableSerializer,
    TableReservationSerializer,
)
from .permissions import IsAdminRole


# ADMIN: GET all tables + POST new table
class AdminTableListCreateView(generics.ListCreateAPIView):

    serializer_class = RestaurantTableSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get_queryset(self):
        return RestaurantTable.objects.all().order_by("id")


# ADMIN: GET one + PATCH/PUT + DELETE
class AdminTableDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = RestaurantTableSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]
    queryset = RestaurantTable.objects.all()


# USER: GET tables, but Cleaning tables are hidden
class UserTableListView(generics.ListAPIView):

    serializer_class = RestaurantTableSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return RestaurantTable.objects.exclude(
            status=RestaurantTable.Status.CLEANING
        ).order_by("id")


# USER: Temporary table reservation for 10 minutes
class SelectTableView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, table_id):

        with transaction.atomic():

            try:
                table = RestaurantTable.objects.select_for_update().get(
                    pk=table_id
                )
            except RestaurantTable.DoesNotExist:
                return Response(
                    {"message": "Table not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            now = timezone.now()

            # Expire old reservations first.
            TableReservation.objects.filter(
                table=table,
                status=TableReservation.Status.ACTIVE,
                expires_at__lte=now
            ).update(
                status=TableReservation.Status.EXPIRED
            )

            if table.status != RestaurantTable.Status.AVAILABLE:
                return Response(
                    {"message": "This table is not available."},
                    status=status.HTTP_409_CONFLICT
                )

            active_reservation = TableReservation.objects.filter(
                table=table,
                status=TableReservation.Status.ACTIVE,
                expires_at__gt=now
            ).first()

            if active_reservation:

                # Same user retrying the request: return existing hold.
                if active_reservation.user_id == request.user.id:
                    return Response(
                        {
                            "message": "Table is already reserved by you.",
                            "reservation": TableReservationSerializer(
                                active_reservation
                            ).data,
                            "table": RestaurantTableSerializer(table).data,
                        },
                        status=status.HTTP_200_OK
                    )

                return Response(
                    {"message": "This table is temporarily reserved."},
                    status=status.HTTP_409_CONFLICT
                )

            # A user changing tables should not keep an old temporary hold.
            TableReservation.objects.filter(
                user=request.user,
                status=TableReservation.Status.ACTIVE,
                expires_at__gt=now
            ).update(
                status=TableReservation.Status.CANCELLED
            )

            reservation = TableReservation.objects.create(
                table=table,
                user=request.user,
                expires_at=now + timedelta(minutes=10)
            )

            return Response(
                {
                    "message": "Table reserved for 10 minutes.",
                    "reservation": TableReservationSerializer(
                        reservation
                    ).data,
                    "table": RestaurantTableSerializer(table).data,
                },
                status=status.HTTP_201_CREATED
            )


# USER: Release their own temporary reservation
class ReleaseTableReservationView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, table_id):

        updated = TableReservation.objects.filter(
            table_id=table_id,
            user=request.user,
            status=TableReservation.Status.ACTIVE
        ).update(
            status=TableReservation.Status.CANCELLED
        )

        if not updated:
            return Response(
                {"message": "No active reservation found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            {"message": "Temporary reservation released."},
            status=status.HTTP_200_OK
        )