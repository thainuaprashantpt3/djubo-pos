from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from menu.models import MenuItem
from .models import Cart, CartItem
from .serializers import CartSerializer


class CartView(APIView):

    permission_classes = [IsAuthenticated]

    # GET: Logged-in user ka cart fetch karna
    def get(self, request):
        cart, created = Cart.objects.get_or_create(
            user=request.user
        )

        serializer = CartSerializer(cart)

        return Response(serializer.data, status=status.HTTP_200_OK)

    # PUT: Cart ke saare items save/update karna
    @transaction.atomic
    def put(self, request):
        items = request.data.get("items", [])

        if not isinstance(items, list):
            return Response(
                {"error": "Invalid cart items."},
                status=status.HTTP_400_BAD_REQUEST
            )

        cart, created = Cart.objects.get_or_create(
            user=request.user
        )

        # Existing cart items remove karna
        cart.items.all().delete()

        for item in items:
            try:
                menu_item_id = item.get("id")
                quantity = int(item.get("quantity", 0))

                if not menu_item_id or quantity < 1:
                    raise ValueError

                menu_item = MenuItem.objects.get(
                    id=menu_item_id,
                    availability="Available"
                )

                CartItem.objects.create(
                    cart=cart,
                    menu_item=menu_item,
                    quantity=quantity
                )

            except (MenuItem.DoesNotExist, ValueError, TypeError):
                return Response(
                    {"error": "Invalid menu item or quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        cart.refresh_from_db()

        serializer = CartSerializer(cart)

        return Response(serializer.data, status=status.HTTP_200_OK)

    # DELETE: Cart clear karna
    def delete(self, request):
        Cart.objects.filter(user=request.user).delete()

        return Response(
            {"message": "Cart cleared successfully."},
            status=status.HTTP_200_OK
        )