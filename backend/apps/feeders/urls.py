from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import FeederViewSet, acknowledge, poll

router = SimpleRouter()
router.register("feeders", FeederViewSet, basename="feeder")
urlpatterns = [
    path("device/poll/", poll, name="device-poll"),
    path("device/ack/", acknowledge, name="device-ack"),
    *router.urls,
]
