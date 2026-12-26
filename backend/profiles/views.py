from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import UserProfile
from .serializers import (
    UserProfileSerializer,
    ChangePasswordSerializer
)


class MyProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile, created = UserProfile.objects.get_or_create(
            user=request.user
        )

        serializer = UserProfileSerializer(profile)

        return Response({
            "success": True,
            "message": "Profile loaded successfully.",
            "user": {
                "id": request.user.id,
                "role": request.user.role,
                **serializer.data
            }
        })

    def patch(self, request):

        profile, created = UserProfile.objects.get_or_create(
            user=request.user
        )

        serializer = UserProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "success": True,
            "message": "Profile updated successfully.",
            "user": {
                "id": request.user.id,
                "role": request.user.role,
                **serializer.data
            }
        })


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        user = request.user

        if user.check_password(
            serializer.validated_data["new_password"]
        ):
            return Response({
                "success": False,
                "message": "New password must be different from current password."
            }, status=400)

        user.set_password(
            serializer.validated_data["new_password"]
        )

        user.save(update_fields=["password"])

        return Response({
            "success": True,
            "message": "Password changed successfully."
        })