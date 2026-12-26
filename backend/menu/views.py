from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import MenuCategory, MenuItem
from .serializers import MenuCategorySerializer, MenuItemSerializer
from .permissions import IsAdminRole

from django.db.models import ProtectedError
from rest_framework.response import Response
from rest_framework import status

import os

from rest_framework import serializers
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser

from django.core.files.storage import default_storage
from django.utils.text import get_valid_filename

from pathlib import Path
from django.conf import settings
from django.core.files.storage import FileSystemStorage


# -------------------------------
# CATEGORY APIs
# -------------------------------

class CategoryListCreateView(generics.ListCreateAPIView):
    queryset = MenuCategory.objects.all().order_by("id")
    serializer_class = MenuCategorySerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsAdminRole()]
        return [IsAuthenticated()]


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    queryset = MenuCategory.objects.all()
    serializer_class = MenuCategorySerializer
    permission_classes = [IsAuthenticated, IsAdminRole]

    def destroy(self, request, *args, **kwargs):

        instance = self.get_object()

        try:
            instance.delete()

        except ProtectedError:
            return Response(
                {
                    "message": "This category contains menu items. Delete or reassign those items first."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


# -------------------------------
# MENU ITEM APIs
# -------------------------------


class MenuItemListCreateView(generics.ListCreateAPIView):

    serializer_class = MenuItemSerializer

    parser_classes = [
        JSONParser,
        MultiPartParser,
        FormParser
    ]

    def get_queryset(self):

        queryset = MenuItem.objects.select_related(
            "category"
        ).all().order_by("id")

        if self.request.user.role != "admin":
            queryset = queryset.filter(
                availability=MenuItem.Availability.AVAILABLE
            )

        return queryset

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAuthenticated(), IsAdminRole()]

        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):

        data = request.data.copy()

        uploaded_image = request.FILES.get("image")

        # Validate uploaded image if provided
        if uploaded_image:

            image_field = serializers.ImageField()

            image_field.run_validation(uploaded_image)

            # Temporarily keep image blank for model serializer validation
            data["image"] = ""

        # Validate all menu item details
        serializer = self.get_serializer(data=data)

        serializer.is_valid(raise_exception=True)

        # Save uploaded image in media/menu_items/
        if uploaded_image:

            filename = get_valid_filename(
                os.path.basename(uploaded_image.name)
            )

            images_directory = Path(settings.BASE_DIR).parent / "assets" / "images"

            images_directory.mkdir(parents=True, exist_ok=True)

            image_storage = FileSystemStorage(location=images_directory)

            saved_filename = image_storage.save(filename, uploaded_image)

            image_path = "assets/images/" + saved_filename

            serializer.save(image=image_path)

        else:

            # Existing manual image path functionality
            serializer.save()

        headers = self.get_success_headers(serializer.data)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )



class MenuItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = MenuItem.objects.select_related("category").all()
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]

