from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Feeder
from .serializers import FeederSerializer


class FeederViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = FeederSerializer

    def get_queryset(self):
        return Feeder.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        self._save_feeder(serializer, owner=self.request.user)

    def perform_update(self, serializer):
        self._save_feeder(serializer)

    def _save_feeder(self, serializer, **kwargs):
        try:
            with transaction.atomic():
                serializer.save(**kwargs)
        except IntegrityError:
            name = serializer.validated_data.get("name")
            if not name:
                raise
            conflicts = self.get_queryset().filter(name__iexact=name)
            if serializer.instance is not None:
                conflicts = conflicts.exclude(pk=serializer.instance.pk)
            if not conflicts.exists():
                raise
            raise serializers.ValidationError(
                {"name": ["You already have a feeder with this name."]}
            ) from None

    @action(detail=True, methods=["post"], url_path="demo-snack")
    def demo_snack(self, request, pk=None):
        feeder = self.get_object()
        feeder.last_demo_snack = timezone.now()
        feeder.save(update_fields=["last_demo_snack"])
        return Response(self.get_serializer(feeder).data)
