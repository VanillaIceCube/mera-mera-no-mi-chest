from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import NotificationViewSet, SampleNotificationView

router = DefaultRouter()
router.register(r"notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("notifications/sample/", SampleNotificationView.as_view())
] + router.urls
