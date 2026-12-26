from django.urls import path

from .views import (
    AdminTableListCreateView,
    AdminTableDetailView,
    UserTableListView,
    SelectTableView,
    ReleaseTableReservationView,
)

urlpatterns = [

    # Admin
    path(
        "admin/",
        AdminTableListCreateView.as_view(),
        name="admin-tables"
    ),

    path(
        "admin/<int:pk>/",
        AdminTableDetailView.as_view(),
        name="admin-table-detail"
    ),

    # User
    path(
        "user/",
        UserTableListView.as_view(),
        name="user-tables"
    ),

    path(
        "select/<int:table_id>/",
        SelectTableView.as_view(),
        name="select-table"
    ),

    path(
        "release/<int:table_id>/",
        ReleaseTableReservationView.as_view(),
        name="release-table-reservation"
    ),
]