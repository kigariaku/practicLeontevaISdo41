from django.shortcuts import redirect
from django.utils.deprecation import MiddlewareMixin
from django.contrib import messages
from .models import UserProfile
from django.utils import timezone

class UpdateLastSeenMiddleware(MiddlewareMixin):
    def process_request(self, request):
        if request.user.is_authenticated:
            try:
                profile = UserProfile.objects.get(user=request.user)
                profile.last_seen = timezone.now()
                profile.is_online = True
                profile.save()
            except UserProfile.DoesNotExist:
                UserProfile.objects.create(
                    user=request.user, last_seen=timezone.now(), is_online=True
                )
        return None


class AdminAccessMiddleware(MiddlewareMixin):
    def process_request(self, request):
        if request.path.startswith('/admin/'):
            excluded_paths = [
                '/admin/login/',
                '/admin/logout/',
                '/admin/password_change/',
                '/admin/password_change/done/',
                '/admin/jsi18n/',
            ]
            
            if request.path in excluded_paths:
                return None

            if not request.user.is_authenticated:
                return None
            
            if not (request.user.is_staff or request.user.is_superuser):
                messages.error(request, '❌ У вас нет прав для доступа к админ-панели')
                return redirect('/')
        
        return None