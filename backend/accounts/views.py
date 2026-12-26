
from datetime import datetime, timezone as dt_timezone

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import (
    RegisterSerializer,
    EmailLoginSerializer,
    LogoutSerializer
)

from .models import RevokedAccessToken
from .serializers import AdminRegisterSerializer
from .permissions import IsAdminRole

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]



class AdminRegisterView(generics.CreateAPIView):
    serializer_class = AdminRegisterSerializer
    permission_classes = [IsAdminRole]



class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = EmailLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        user = data["user"]

        return Response({
            "success": True,
            "access": data["access"],
            "refresh": data["refresh"],
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role
            }
        }, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        return Response({
            "success": True,
            "message": "Authentication successful",
            "user": {
                "id": user.id,
                "name": user.name,
                "username": user.username,
                "email": user.email,
                "role": user.role
            }
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Blacklist refresh token
        serializer.save()

        # Revoke current access token
        access_token = request.auth

        jti = access_token["jti"]
        expiry_timestamp = access_token["exp"]

        expires_at = datetime.fromtimestamp(
            expiry_timestamp,
            tz=dt_timezone.utc
        )

        RevokedAccessToken.objects.get_or_create(
            jti=jti,
            defaults={
                "user": request.user,
                "expires_at": expires_at
            }
        )

        return Response(
            {"success": True, "message": "Logout successful"},
            status=status.HTTP_205_RESET_CONTENT
        )
