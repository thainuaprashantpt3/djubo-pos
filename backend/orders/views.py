
from decimal import Decimal
import random

from django.db import transaction
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from menu.models import MenuItem
from tables.models import RestaurantTable

from .models import Order, OrderItem, OrderStatusHistory
from .serializers import OrderSerializer


class OrderListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role == "admin":
            orders = Order.objects.all()
        else:
            orders = Order.objects.filter(created_by=request.user)

        orders = orders.select_related(
            "created_by",
            "table",
            "cancelled_by"
        ).prefetch_related(
            "items__menu_item",
            "status_history__updated_by"
        )

        return Response(OrderSerializer(orders, many=True).data)

    @transaction.atomic
    def post(self, request):

        data = request.data
        items = data.get("items", [])
        order_type = data.get("type")
        customer = str(data.get("customer", "")).strip()
        phone = str(data.get("phone", "")).strip()
        payment_method = data.get("paymentMethod")
        delivery_address = str(data.get("deliveryAddress", "")).strip()

        if not isinstance(items, list) or not items:
            return Response(
                {"message": "Order items are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if order_type not in Order.OrderType.values:
            return Response(
                {"message": "Invalid order type."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not customer:
            return Response(
                {"message": "Customer name is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(phone) != 10 or not phone.isdigit():
            return Response(
                {"message": "Enter a valid 10 digit phone number."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment_method not in Order.PaymentMethod.values:
            return Response(
                {"message": "Invalid payment method."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if (
            order_type == Order.OrderType.DELIVERY
            and not delivery_address
        ):
            return Response(
                {"message": "Delivery address is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Lock the selected table to prevent simultaneous bookings.
        table = None

        if order_type == Order.OrderType.DINE_IN:

            table_id = data.get("tableId")

            if not table_id:
                return Response(
                    {"message": "Table is required for Dine In."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                table = RestaurantTable.objects.select_for_update().get(
                    id=table_id
                )
            except (RestaurantTable.DoesNotExist, ValueError, TypeError):
                return Response(
                    {"message": "Selected table does not exist."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if table.status != RestaurantTable.Status.AVAILABLE:
                return Response(
                    {"message": "Selected table is not available."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        validated_items = []
        subtotal = Decimal("0.00")
        item_count = 0
        seen_menu_item_ids = set()

        for item in items:

            if not isinstance(item, dict):
                return Response(
                    {"message": "Invalid order item."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            menu_item_id = item.get("menuItemId")
            quantity = item.get("quantity")

            if (
                isinstance(menu_item_id, bool)
                or not str(menu_item_id).isdigit()
                or int(menu_item_id) <= 0
                or isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity <= 0
            ):
                return Response(
                    {"message": "Invalid menu item or quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            menu_item_id = int(menu_item_id)

            if menu_item_id in seen_menu_item_ids:
                return Response(
                    {"message": "Duplicate menu items are not allowed."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            seen_menu_item_ids.add(menu_item_id)

            try:
                menu_item = MenuItem.objects.get(
                    id=menu_item_id,
                    availability=MenuItem.Availability.AVAILABLE
                )
            except MenuItem.DoesNotExist:
                return Response(
                    {
                        "message": (
                            f"Menu item {menu_item_id} does not exist "
                            "or is unavailable."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Always use the database price, never the frontend price.
            price = menu_item.price

            subtotal += price * quantity
            item_count += quantity

            validated_items.append({
                "menu_item": menu_item,
                "name": menu_item.item,
                "price": price,
                "quantity": quantity
            })

        order = Order.objects.create(
            order_number=self.generate_order_number(),
            created_by=request.user,
            order_type=order_type,
            table=table,
            customer=customer,
            phone=phone,
            delivery_address=delivery_address,
            payment_method=payment_method,
            item_count=item_count,
            subtotal=subtotal,
            total=subtotal
        )

        for item in validated_items:
            OrderItem.objects.create(
                order=order,
                menu_item=item["menu_item"],
                name=item["name"],
                price=item["price"],
                quantity=item["quantity"]
            )

        OrderStatusHistory.objects.create(
            order=order,
            status=Order.Status.PENDING,
            updated_by=request.user,
            note="Order placed successfully."
        )

        if table:
            table.status = RestaurantTable.Status.OCCUPIED
            table.save(update_fields=["status", "updated_at"])

        order = Order.objects.select_related(
            "created_by",
            "table",
            "cancelled_by"
        ).prefetch_related(
            "items",
            "status_history__updated_by"
        ).get(id=order.id)

        return Response(
            {
                "success": True,
                "message": "Order placed successfully.",
                "order": OrderSerializer(order).data
            },
            status=status.HTTP_201_CREATED
        )

    def generate_order_number(self):

        timestamp = timezone.now().strftime("%Y%m%d%H%M%S")
        return f"ORD-{timestamp}-{random.randint(1000, 9999)}"


class OrderDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get_order(self, request, order_id):

        try:
            order = Order.objects.select_related(
                "created_by",
                "table",
                "cancelled_by"
            ).prefetch_related(
                "items",
                "status_history__updated_by"
            ).get(order_number=order_id)
        except Order.DoesNotExist:
            return None

        if (
            request.user.role != "admin"
            and order.created_by_id != request.user.id
        ):
            return None

        return order

    def release_table_if_no_active_orders(self, table):

        if not table:
            return None

        # Lock table before checking its active orders.
        table = RestaurantTable.objects.select_for_update().get(
            id=table.id
        )

        active_orders = Order.objects.filter(
            table=table
        ).exclude(
            status__in=[
                Order.Status.CANCELLED,
                Order.Status.COMPLETED
            ]
        ).exists()

        if (
            not active_orders
            and table.status == RestaurantTable.Status.OCCUPIED
        ):
            table.status = RestaurantTable.Status.AVAILABLE
            table.save(update_fields=["status", "updated_at"])
            return True

        return False

    def get(self, request, order_id):

        order = self.get_order(request, order_id)

        if not order:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(OrderSerializer(order).data)

    @transaction.atomic
    def patch(self, request, order_id):

        try:
            order = Order.objects.select_for_update().select_related(
                "table"
            ).get(order_number=order_id)
        except Order.DoesNotExist:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        is_admin = request.user.role == "admin"
        is_owner = order.created_by_id == request.user.id

        allowed_fields = {"status", "payment", "note"}
        unsupported_fields = set(request.data.keys()) - allowed_fields

        if unsupported_fields:
            return Response(
                {
                    "message": (
                        "Unsupported order fields: "
                        + ", ".join(sorted(unsupported_fields))
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        new_status = request.data.get("status")
        payment = request.data.get("payment")

        # Normal users can only cancel their own Pending orders.
        if not is_admin:

            if not is_owner:
                return Response(
                    {"message": "You cannot update another user's order."},
                    status=status.HTTP_403_FORBIDDEN
                )

            if (
                new_status != Order.Status.CANCELLED
                or order.status != Order.Status.PENDING
                or payment is not None
            ):
                return Response(
                    {
                        "message": (
                            "Customers can only cancel their own Pending orders."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

        status_changed = False

        if new_status is not None:

            if new_status not in Order.Status.values:
                return Response(
                    {"message": "Invalid order status."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Do not reopen a completed or cancelled order.
            if (
                order.status in [
                    Order.Status.COMPLETED,
                    Order.Status.CANCELLED
                ]
                and new_status != order.status
            ):
                return Response(
                    {"message": "Completed or cancelled orders cannot be reopened."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if new_status != order.status:

                order.status = new_status
                status_changed = True

                if new_status == Order.Status.COMPLETED:
                    order.completed_at = timezone.now()

                elif new_status == Order.Status.CANCELLED:
                    order.completed_at = None
                    order.cancelled_at = timezone.now()
                    order.cancelled_by = request.user

                OrderStatusHistory.objects.create(
                    order=order,
                    status=new_status,
                    updated_by=request.user,
                    note=str(
                        request.data.get(
                            "note",
                            "Order status updated."
                        )
                    )
                )

        if payment is not None:

            if not is_admin:
                return Response(
                    {"message": "Only admin can update payment status."},
                    status=status.HTTP_403_FORBIDDEN
                )

            if payment not in Order.PaymentStatus.values:
                return Response(
                    {"message": "Invalid payment status."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            order.payment = payment

        if status_changed or payment is not None:
            order.save()

        table_released = None
        table_message = ""

        if (
            status_changed
            and order.status in [
                Order.Status.CANCELLED,
                Order.Status.COMPLETED
            ]
            and order.table_id
        ):
            table_released = self.release_table_if_no_active_orders(
                order.table
            )

            if table_released:
                table_message = "Table is now Available."
            else:
                table_message = (
                    "Another active order exists or the table is not Occupied. "
                    "Table status was not changed."
                )

        order = Order.objects.select_related(
            "created_by",
            "table",
            "cancelled_by"
        ).prefetch_related(
            "items",
            "status_history__updated_by"
        ).get(id=order.id)

        response_data = OrderSerializer(order).data
        response_data["message"] = (
            "Order cancelled successfully."
            if order.status == Order.Status.CANCELLED
            else "Order updated successfully."
        )
        response_data["tableReleased"] = table_released
        response_data["tableMessage"] = table_message

        return Response(response_data)

    @transaction.atomic
    def delete(self, request, order_id):

        if request.user.role != "admin":
            return Response(
                {"message": "Only admin can delete orders."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            order = Order.objects.select_for_update().select_related(
                "table"
            ).get(order_number=order_id)
        except Order.DoesNotExist:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        table = order.table

        order.delete()

        table_released = self.release_table_if_no_active_orders(table)

        return Response({
            "success": True,
            "message": "Order deleted successfully.",
            "tableReleased": table_released
        })
