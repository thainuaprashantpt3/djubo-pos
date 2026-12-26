from django.urls import path

from .views import MyProfileView, ChangePasswordView


urlpatterns = [
    path("me/", MyProfileView.as_view(), name="my-profile"),
    path(
        "change-password/",
        ChangePasswordView.as_view(),
        name="change-password"
    ),
]
