from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    bio = models.TextField(blank=True)
    last_seen = models.DateTimeField(default=timezone.now)
    is_online = models.BooleanField(default=False)

    def __str__(self):
        return self.user.username

    @property
    def online_status(self):
        now = timezone.now()
        time_diff = now - self.last_seen
        if self.is_online and time_diff.seconds > 120:
            self.is_online = False
            self.save(update_fields=["is_online"])

        return self.is_online and time_diff.seconds < 120

    def update_online_status(self):
        now = timezone.now()
        time_diff = now - self.last_seen
        if self.is_online and time_diff.seconds > 120:
            self.is_online = False
            self.save(update_fields=["is_online"])

        return self.is_online

    @property
    def status_display(self):
        if self.online_status:
            return "В сети"
        else:
            return f"Был(а) в сети: {self.last_seen.strftime('%d.%m.%Y, %H:%M:%S')}"

    @property
    def post_count(self):
        return self.user.post_set.count()


class Post(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    location = models.CharField(max_length=200)
    description = models.TextField()
    image = models.ImageField(upload_to="posts/", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    @property
    def like_count(self):
        return self.likes.filter(is_like=True).count()

    @property
    def dislike_count(self):
        return self.likes.filter(is_like=False).count()


class Like(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="likes")
    is_like = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["user", "post"]

    @property
    def like_count(self):
        return self.post.likes.filter(is_like=True).count()
    
    @property
    def dislike_count(self):
        return self.post.likes.filter(is_like=False).count()


class Comment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username}: {self.text[:50]}"


class UserActivity(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    action = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.action}"
