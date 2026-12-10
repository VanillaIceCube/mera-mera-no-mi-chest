from rest_framework.routers import SimpleRouter

from .views import FeederViewSet

router = SimpleRouter()
router.register("feeders", FeederViewSet, basename="feeder")
urlpatterns = router.urls
