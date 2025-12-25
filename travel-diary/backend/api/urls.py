from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views

router = DefaultRouter()
router.register(r"posts", views.PostViewSet, basename="post")
router.register(
    r"posts/(?P<post_pk>\d+)/comments", views.CommentViewSet, basename="comment"
)
router.register(r'profile-update', views.ProfileUpdateViewSet, basename='profile-update')
urlpatterns = [
    path("", include(router.urls)),
    path("register/", views.RegisterView.as_view(), name="register"),
    path("token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("profile/", views.UserProfileView.as_view(), name="profile"),
    path("profile/<int:user_id>/", views.UserProfileByIdView.as_view(), name="profile_by_id"),
    path("profile/<str:username>/", views.UserProfileByUsernameView.as_view(), name="profile_by_username"),
    path("profile/update/", views.UpdateProfileView.as_view(), name="update_profile"),
    path("stats/", views.UserStatsView.as_view(), name="user_stats"),
    path("update-online/", views.UpdateOnlineStatusView.as_view(), name="update_online"),
    path("profile/set-offline/", views.SetOfflineView.as_view(), name="set_offline"),
    path("find-user/", views.FindUserView.as_view(), name="find_user"),
    path("admin/stats/", views.AdminStatsView.as_view(), name="admin_stats"),
    path("admin/users/", views.AdminUsersView.as_view(), name="admin_users"),
    path("admin/users/<int:user_id>/block/", views.AdminBlockUserView.as_view(), name="admin_block_user"),
    path("admin/check/", views.CheckAdminView.as_view(), name="admin_check"),
]

