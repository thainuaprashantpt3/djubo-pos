
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator


class Order(models.Model):

    class OrderType(models.TextChoices):
        DINE_IN = "Dine In", "Dine In"
        TAKEAWAY = "Takeaway", "Takeaway"
        DELIVERY = "Delivery", "Delivery"

    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        PREPARING = "Preparing", "Preparing"
        READY = "Ready", "Ready"
        COMPLETED = "Completed", "Completed"
        CANCELLED = "Cancelled", "Cancelled"

    class PaymentStatus(models.TextChoices):
        UNPAID = "Unpaid", "Unpaid"
        PAID = "Paid", "Paid"

    class PaymentMethod(models.TextChoices):
        CASH = "Cash", "Cash"
        UPI = "UPI", "UPI"

    # Public order ID, e.g. ORD-20261226093000-1234
    order_number = models.CharField(
        max_length=40,
        unique=True
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="orders"
    )

    order_type = models.CharField(
        max_length=20,
        choices=OrderType.choices
    )

    table = models.ForeignKey(
        "tables.RestaurantTable",
        on_delete=models.PROTECT,
        related_name="orders",
        null=True,
        blank=True
    )

    customer = models.CharField(max_length=150)

    phone = models.CharField(max_length=10)

    delivery_address = models.TextField(blank=True)

    payment = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.UNPAID
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    item_count = models.PositiveIntegerField(default=0)

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    completed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    cancelled_at = models.DateTimeField(
        null=True,
        blank=True
    )

    cancelled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="cancelled_orders",
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["created_by", "created_at"]),
        ]

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="items"
    )

    menu_item = models.ForeignKey(
        "menu.MenuItem",
        on_delete=models.PROTECT,
        related_name="order_items"
    )

    # Snapshot: menu item name and price at order time
    name = models.CharField(max_length=150)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    @property
    def line_total(self):
        return self.price * self.quantity

    def __str__(self):
        return f"{self.name} x {self.quantity}"


class OrderStatusHistory(models.Model):

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="status_history"
    )

    status = models.CharField(
        max_length=20,
        choices=Order.Status.choices
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="order_status_updates"
    )

    note = models.TextField(blank=True)

    updated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["updated_at"]

    def __str__(self):
        return f"{self.order.order_number} - {self.status}"
