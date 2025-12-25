from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from django.contrib.auth.models import User
from django.utils import timezone
from .models import UserProfile, Post, Like, Comment, UserActivity
from .serializers import (
    UserSerializer,
    UserProfileSerializer,
    PostSerializer,
    CommentSerializer,
    LikeSerializer,
    UserActivitySerializer,
)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = UserSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            user = User.objects.create_user(
                username=request.data["username"],
                email=request.data.get("email", ""),
                password=request.data["password"],
            )
            user.is_active = True
            user.save()
            UserProfile.objects.create(user=user)

            from rest_framework_simplejwt.tokens import RefreshToken

            refresh = RefreshToken.for_user(user)

            return Response(
                {
                    "message": "User created successfully",
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        profile, created = UserProfile.objects.get_or_create(user=self.request.user)

        now = timezone.now()
        time_diff = now - profile.last_seen
        if profile.is_online and time_diff.seconds > 300:  # 5 минут
            profile.is_online = False
            profile.save(update_fields=["is_online"])

        return profile


class PostViewSet(viewsets.ModelViewSet):
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Post.objects.all().order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
        UserActivity.objects.create(user=self.request.user, action="create_post")

    @action(detail=True, methods=["post"])
    def like(self, request, pk=None):
        post = self.get_object()

        existing_like = Like.objects.filter(user=request.user, post=post).first()

        if existing_like:
            if existing_like.is_like:
                existing_like.delete()
                return Response({"status": "like_removed"})
            else:
                existing_like.is_like = True
                existing_like.save()
                return Response({"status": "liked"})
        else:
            Like.objects.create(user=request.user, post=post, is_like=True)
            return Response({"status": "liked"})

    @action(detail=True, methods=["post"])
    def dislike(self, request, pk=None):
        post = self.get_object()

        existing_like = Like.objects.filter(user=request.user, post=post).first()

        if existing_like:
            if not existing_like.is_like:
                existing_like.delete()
                return Response({"status": "dislike_removed"})
            else:
                existing_like.is_like = False
                existing_like.save()
                return Response({"status": "disliked"})
        else:
            Like.objects.create(user=request.user, post=post, is_like=False)
            return Response({"status": "disliked"})



class CommentViewSet(viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Comment.objects.filter(post_id=self.kwargs["post_pk"])

    def perform_create(self, serializer):
        post_id = self.kwargs["post_pk"]
        serializer.save(user=self.request.user, post_id=post_id)
        UserActivity.objects.create(user=self.request.user, action="comment")


class UserStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        user_posts = Post.objects.filter(user=user)
        like_count = Like.objects.filter(post__in=user_posts, is_like=True).count()
        dislike_count = Like.objects.filter(post__in=user_posts, is_like=False).count()
        profile = UserProfile.objects.get(user=user)

        data = {
            "username": user.username,
            "post_count": user.post_set.count(),
            "like_count": like_count,  
            "dislike_count": dislike_count, 
            "comment_count": Comment.objects.filter(user=user).count(),
            "last_seen": profile.last_seen,
            "is_online": profile.is_online,
            "registration_date": user.date_joined,
        }
        return Response(data)


class UpdateOnlineStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        profile = UserProfile.objects.get(user=request.user)
        profile.last_seen = timezone.now()
        profile.save()
        return Response({"status": "online status updated"})


class FindUserView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        email = request.query_params.get("email", "")
        username = request.query_params.get("username", "")

        users = User.objects.all()
        if email:
            users = users.filter(email=email)
        if username:
            users = users.filter(username=username)

        if users.exists():
            user = users.first()
            return Response(
                {"id": user.id, "username": user.username, "email": user.email}
            )
        return Response({"detail": "User not found"}, status=404)


from .permissions import IsAdminUser, IsOwnerOrReadOnly, IsAdminOrReadOnly


class AdminStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        from django.db.models import Count

        total_users = User.objects.count()
        total_posts = Post.objects.count()
        total_comments = Comment.objects.count()
        total_likes = Like.objects.count()

        from django.db.models.functions import TruncDate

        posts_by_day = (
            Post.objects.annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(count=Count("id"))
            .order_by("-date")[:7]
        )

        users_by_day = (
            User.objects.annotate(date=TruncDate("date_joined"))
            .values("date")
            .annotate(count=Count("id"))
            .order_by("-date")[:7]
        )

        return Response(
            {
                "total_users": total_users,
                "total_posts": total_posts,
                "total_comments": total_comments,
                "total_likes": total_likes,
                "posts_by_day": list(posts_by_day),
                "users_by_day": list(users_by_day),
            }
        )


class AdminUsersView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = User.objects.all().order_by("-date_joined")
        data = []
        for user in users:
            profile = UserProfile.objects.filter(user=user).first()
            data.append(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "is_active": user.is_active,
                    "is_staff": user.is_staff,
                    "is_superuser": user.is_superuser,
                    "date_joined": user.date_joined,
                    "last_login": user.last_login,
                    "post_count": user.post_set.count(),
                    "is_online": profile.is_online if profile else False,
                    "last_seen": profile.last_seen if profile else None,
                }
            )
        return Response(data)


class AdminUsersView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        users = User.objects.all().order_by("-date_joined")
        data = []
        for user in users:
            data.append(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "is_active": user.is_active,
                    "is_staff": user.is_staff,
                    "is_superuser": user.is_superuser,
                    "date_joined": user.date_joined,
                    "post_count": user.post_set.count(),
                }
            )
        return Response(data)

    def post(self, request, user_id=None):
        user = get_object_or_404(User, id=user_id)
        user.is_active = not user.is_active
        user.save()
        return Response({"status": "success", "is_active": user.is_active})


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        profile, created = UserProfile.objects.get_or_create(user=self.request.user)
        if not created:
            profile.last_seen = timezone.now()
            profile.save()
        return profile


class UpdateProfileView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        print()

        try:
            profile = UserProfile.objects.get(user=request.user)

            print("Полученные данные:", request.data)
            print("Полученные файлы:", request.FILES)

            if "bio" in request.data:
                profile.bio = request.data["bio"]
                print(f"Био обновлено: {profile.bio}")

            if "avatar" in request.FILES:
                profile.avatar = request.FILES["avatar"]
                print(f"Аватар обновлен: {request.FILES['avatar'].name}")

            profile.save()

            return Response(
                {
                    "success": True,
                    "message": "Профиль успешно обновлен!",
                    "bio": profile.bio,
                    "avatar_url": (
                        request.build_absolute_uri(profile.avatar.url)
                        if profile.avatar
                        else None
                    ),
                }
            )

        except Exception as e:
            print(f"Ошибка: {e}")
            return Response({"success": False, "error": str(e)}, status=400)


from rest_framework import viewsets, mixins


class ProfileUpdateViewSet(
    mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet
):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_queryset(self):
        return UserProfile.objects.filter(user=self.request.user)

    def get_object(self):
        obj, created = UserProfile.objects.get_or_create(user=self.request.user)
        return obj

    def update(self, request, *args, **kwargs):
        instance = self.get_object()

        if "bio" in request.data:
            instance.bio = request.data["bio"]

        if "avatar" in request.FILES:
            instance.avatar = request.FILES["avatar"]

        instance.save()

        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class UserProfileByIdView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.AllowAny]

    def get_object(self):
        user_id = self.kwargs.get("user_id")
        user = get_object_or_404(User, id=user_id)
        profile, created = UserProfile.objects.get_or_create(user=user)
        if not created:
            profile.last_seen = timezone.now()
            profile.save()
        return profile


class UserProfileByUsernameView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.AllowAny]

    def get_object(self):
        username = self.kwargs.get("username")
        user = get_object_or_404(User, username=username)
        profile, created = UserProfile.objects.get_or_create(user=user)
        if not created:
            profile.last_seen = timezone.now()
            profile.save()
        return profile


class UpdateLastSeenMixin:
    def dispatch(self, request, *args, **kwargs):
        if request.user.is_authenticated:
            UserProfile.objects.filter(user=request.user).update(
                last_seen=timezone.now()
            )
        return super().dispatch(request, *args, **kwargs)


class SetOfflineView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            profile = UserProfile.objects.get(user=request.user)

            profile.is_online = False
            profile.last_seen = timezone.now()
            profile.save()

            print(f"Пользователь {request.user.username} установлен как оффлайн")

            return Response(
                {
                    "status": "success",
                    "message": "Статус оффлайн установлен",
                    "is_online": False,
                    "last_seen": profile.last_seen,
                }
            )

        except UserProfile.DoesNotExist:

            profile = UserProfile.objects.create(
                user=request.user, is_online=False, last_seen=timezone.now()
            )

            return Response(
                {
                    "status": "success",
                    "message": "Профиль создан со статусом оффлайн",
                    "is_online": False,
                    "last_seen": profile.last_seen,
                }
            )

        except Exception as e:
            return Response(
                {"status": "error", "message": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )

class CheckAdminView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        is_admin = request.user.is_staff or request.user.is_superuser
        
        return Response({
            "is_admin": is_admin,
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
            "username": request.user.username,
            "email": request.user.email,
            "can_access_django_admin": is_admin,
        })

class AdminBlockUserView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, user_id):
        try:
            user = get_object_or_404(User, id=user_id)
            if user.is_superuser:
                return Response(
                    {"error": "Нельзя блокировать суперпользователя"},
                    status=status.HTTP_403_FORBIDDEN,
                )

            user.is_active = not user.is_active
            user.save()

            action = "разблокирован" if user.is_active else "заблокирован"

            return Response(
                {
                    "status": "success",
                    "user_id": user.id,
                    "username": user.username,
                    "is_active": user.is_active,
                    "message": f"Пользователь {user.username} {action}",
                }
            )

        except Exception as e:
            return Response(
                {"status": "error", "message": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )
