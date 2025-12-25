from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User
from .models import UserProfile, Post, Like, Comment, UserActivity


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = "Профиль"


class CustomUserAdmin(UserAdmin):
    inlines = (UserProfileInline,)
    list_display = (
        "username",
        "email",
        "first_name",
        "last_name",
        "is_staff",
        "is_active",
    )
    list_filter = ("is_staff", "is_superuser", "is_active")


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "user",
        "location",
        "created_at",
        "like_count",
        "dislike_count",
    )
    list_filter = ("created_at", "user")
    search_fields = ("title", "description", "location")
    date_hierarchy = "created_at"


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "text_preview", "created_at")
    list_filter = ("created_at", "user")
    search_fields = ("text", "user__username")

    def text_preview(self, obj):
        return obj.text[:50] + "..." if len(obj.text) > 50 else obj.text

    text_preview.short_description = "Текст"


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "is_like", "created_at")
    list_filter = ("is_like", "created_at")


@admin.register(UserActivity)
class UserActivityAdmin(admin.ModelAdmin):
    list_display = ("user", "action", "created_at")
    list_filter = ("action", "created_at")
    search_fields = ("user__username", "action")


admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)


class UserStatsAdmin(admin.ModelAdmin):
    list_display = (
        "username",
        "post_count",
        "like_count",
        "dislike_count",
        "last_seen",
    )

    def username(self, obj):
        return obj.user.username

    def post_count(self, obj):
        return obj.user.post_set.count()

    def like_count(self, obj):
        user_posts = Post.objects.filter(user=obj.user)
        return Like.objects.filter(post__in=user_posts, is_like=True).count()

    def dislike_count(self, obj):
        user_posts = Post.objects.filter(user=obj.user)
        return Like.objects.filter(post__in=user_posts, is_like=False).count()


admin.site.register(UserProfile, UserStatsAdmin)
