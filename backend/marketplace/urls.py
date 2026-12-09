from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

router = DefaultRouter()
router.register("categories", views.CategoryViewSet, basename="category")
router.register("zones", views.ZoneViewSet, basename="zone")

urlpatterns = [
    path("auth/register/", views.RegisterView.as_view()),
    path("auth/login/", views.LoginView.as_view()),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("auth/password/", views.ChangePasswordView.as_view()),
    path("auth/forgot-password/", views.ForgotPasswordView.as_view()),
    path("auth/reset-password/", views.ResetPasswordView.as_view()),
    path("stats/", views.PublicStatsView.as_view()),
    path("me/", views.MeView.as_view()),
    path("artisans/", views.ArtisanListView.as_view()),
    path("artisans/me/", views.MyProfileView.as_view()),
    path("artisans/me/<str:kind>/", views.MyProfileItemsView.as_view()),
    path("artisans/me/<str:kind>/<int:pk>/", views.MyProfileItemsView.as_view()),
    path("artisans/<int:pk>/", views.ArtisanDetailView.as_view()),
    path("artisans/<int:pk>/reviews/", views.ArtisanReviewsView.as_view()),
    path("favorites/", views.FavoriteView.as_view()),
    path("favorites/<int:pk>/", views.FavoriteView.as_view()),
    path("requests/", views.RequestListCreateView.as_view()),
    path("requests/<int:pk>/", views.RequestDetailView.as_view()),
    path("requests/<int:pk>/messages/", views.MessageView.as_view()),
    path("requests/<int:pk>/review/", views.ReviewView.as_view()),
    path("requests/<int:pk>/quote.pdf/", views.QuotePdfView.as_view()),
    path("requests/<int:pk>/<str:action>/", views.RequestActionView.as_view()),
    path("reviews/<int:pk>/reply/", views.ReviewReplyView.as_view()),
    path("reports/", views.ReportCreateView.as_view()),
    path("notifications/", views.NotificationView.as_view()),
    path("admin/stats/", views.AdminStatsView.as_view()),
    path("admin/artisans/", views.AdminArtisanListView.as_view()),
    path("admin/artisans/<int:pk>/<str:decision>/", views.AdminArtisanDecisionView.as_view()),
    path("admin/users/", views.AdminUserListView.as_view()),
    path("admin/users/<int:pk>/<str:action>/", views.AdminUserActionView.as_view()),
    path("admin/reports/", views.AdminReportListView.as_view()),
    path("admin/reports/<int:pk>/", views.AdminReportDecisionView.as_view()),
] + router.urls
