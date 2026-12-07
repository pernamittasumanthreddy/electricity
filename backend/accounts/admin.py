from django.contrib import admin
from .models import User, UserNotification, UserProfile

admin.site.register(User)
admin.site.register(UserProfile)
admin.site.register(UserNotification)
