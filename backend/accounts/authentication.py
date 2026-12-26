from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.exceptions import AuthenticationFailed
from .models import RevokedAccessToken


class CustomJWTAuthentication(JWTAuthentication):

    def get_validated_token(self, raw_token):

        validated_token = super().get_validated_token(raw_token)

        jti = validated_token.get("jti")

        if RevokedAccessToken.objects.filter(jti=jti).exists():
            raise AuthenticationFailed(
                "This access token has been revoked. Please login again."
            )

        return validated_token