
from django.db import models
from django.core.validators import MinValueValidator


class MenuCategory(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class MenuItem(models.Model):

    class ItemType(models.TextChoices):
        VEG = "Veg", "Veg"
        NON_VEG = "Non-Veg", "Non-Veg"
        VEGAN = "Vegan", "Vegan"

    class Availability(models.TextChoices):
        AVAILABLE = "Available", "Available"
        UNAVAILABLE = "Unavailable", "Unavailable"

    item = models.CharField(max_length=150)

    category = models.ForeignKey(
        MenuCategory,
        on_delete=models.PROTECT,
        related_name="menu_items"
    )

    type = models.CharField(
        max_length=20,
        choices=ItemType.choices
    )

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    availability = models.CharField(
        max_length=20,
        choices=Availability.choices,
        default=Availability.AVAILABLE
    )

    description = models.TextField(blank=True)

    image = models.CharField(
        max_length=500,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.item
