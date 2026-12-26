
from datetime import timedelta
from decimal import Decimal

from django.db.models import Sum, Count
from django.db.models.functions import TruncDate
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from orders.models import Order
from orders.serializers import OrderSerializer
from tables.models import RestaurantTable

from datetime import timedelta, datetime, time


class IsAdminRole(IsAuthenticated):
    """
    Allow only authenticated users whose role is admin.
    """

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.role == "admin"
        )


class DashboardView(APIView):

    permission_classes = [IsAdminRole]

    def get(self, request):

        today = timezone.localdate()

        today_start = timezone.make_aware(
            datetime.combine(today, time.min)
        )

        tomorrow_start = today_start + timedelta(days=1)

        # ---------------------------------
        # 1. TODAY'S ORDERS
        # ---------------------------------

        today_orders = Order.objects.filter(
            created_at__gte=today_start,
            created_at__lt=tomorrow_start
        )

        total_orders = today_orders.count()

        completed_orders = today_orders.filter(
            status=Order.Status.COMPLETED
        ).count()

        pending_orders = today_orders.filter(
            status=Order.Status.PENDING
        ).count()

        # ---------------------------------
        # 2. REVENUE: PAID + COMPLETED ONLY
        # ---------------------------------

        paid_completed_orders = Order.objects.filter(
            payment=Order.PaymentStatus.PAID,
            status=Order.Status.COMPLETED
        )

        today_paid_completed = paid_completed_orders.filter(
            created_at__gte=today_start,
            created_at__lt=tomorrow_start
        )

        revenue_data = today_paid_completed.aggregate(
            revenue=Sum("total"),
            order_count=Count("id")
        )

        today_revenue = revenue_data["revenue"] or Decimal("0.00")
        revenue_order_count = revenue_data["order_count"] or 0

        average_order_value = (
            today_revenue / revenue_order_count
            if revenue_order_count
            else Decimal("0.00")
        )

        # ---------------------------------
        # 3. TABLE STATISTICS
        # ---------------------------------

        total_tables = RestaurantTable.objects.count()

        available_tables = RestaurantTable.objects.filter(
            status=RestaurantTable.Status.AVAILABLE
        ).count()

        # ---------------------------------
        # 4. ORDER STATUS BREAKDOWN
        # ---------------------------------

        order_status = {
            "completed": today_orders.filter(
                status=Order.Status.COMPLETED
            ).count(),

            "preparing": today_orders.filter(
                status=Order.Status.PREPARING
            ).count(),

            "pending": today_orders.filter(
                status=Order.Status.PENDING
            ).count(),

            "ready": today_orders.filter(
                status=Order.Status.READY
            ).count(),

            "cancelled": today_orders.filter(
                status=Order.Status.CANCELLED
            ).count(),
        }

        # ---------------------------------
        # 5. SALES ANALYTICS
        # ---------------------------------

        sales_data = {
            "7days": self.get_sales_data(today, 7),
            "30days": self.get_sales_data(today, 30),
            "month": self.get_month_sales_data(today),
        }

        # ---------------------------------
        # 6. RECENT ORDERS
        # ---------------------------------

        recent_orders_queryset = (
            Order.objects
            .select_related("created_by", "table", "cancelled_by")
            .prefetch_related("items")
            .order_by("-created_at")[:5]
        )

        serialized_orders = OrderSerializer(
            recent_orders_queryset,
            many=True
        ).data

        recent_orders = []

        status_classes = {
            "Pending": "pending",
            "Preparing": "preparing",
            "Ready": "ready",
            "Completed": "completed",
            "Cancelled": "cancelled",
        }

        for order in serialized_orders:
            recent_orders.append({
                "id": order["id"],
                "customer": order["customer"],
                "type": order["type"],
                "amount": order["total"],
                "status": order["status"],
                "statusClass": status_classes.get(
                    order["status"],
                    "pending"
                )
            })

        # ---------------------------------
        # 7. FINAL RESPONSE
        # ---------------------------------

        return Response({
            "overview": {
                "total_revenue": float(today_revenue),
                "completed_orders": completed_orders,
                "average_order_value": float(average_order_value),
                "total_orders": total_orders,
                "today_sales": float(today_revenue),
                "available_tables": available_tables,
                "total_tables": total_tables,
                "pending_orders": pending_orders,
            },

            "order_status": order_status,

            "sales_data": sales_data,

            "recent_orders": recent_orders,
        })

    def get_sales_data(self, today, days):

        start_date = today - timedelta(days=days - 1)

        return self.aggregate_sales(
            start_date,
            today
        )

    def get_month_sales_data(self, today):

        start_date = today.replace(day=1)

        return self.aggregate_sales(
            start_date,
            today
        )

    def aggregate_sales(self, start_date, end_date):

        start_datetime = timezone.make_aware(
            datetime.combine(start_date, time.min)
        )

        end_datetime = timezone.make_aware(
            datetime.combine(end_date + timedelta(days=1), time.min)
        )

        sales = (
            Order.objects
            .filter(
                payment=Order.PaymentStatus.PAID,
                status=Order.Status.COMPLETED,
                created_at__gte=start_datetime,
                created_at__lt=end_datetime
            )
            .annotate(sale_date=TruncDate("created_at"))
            .values("sale_date")
            .annotate(total_sales=Sum("total"))
            .order_by("sale_date")
        )

        sales_map = {
            item["sale_date"]: float(item["total_sales"] or 0)
            for item in sales
        }

        labels = []
        values = []

        current_date = start_date

        while current_date <= end_date:

            labels.append(current_date.strftime("%d %b"))
            values.append(sales_map.get(current_date, 0))

            current_date += timedelta(days=1)

        highest_value = max(values, default=0)

        return {
            "description": (
                f"Paid and completed sales from "
                f"{start_date.strftime('%d %b')} to "
                f"{end_date.strftime('%d %b %Y')}"
            ),
            "labels": labels,
            "values": values,
            "highestValue": highest_value,
        }
