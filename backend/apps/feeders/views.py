from urllib.parse import urlsplit

from django.core.validators import URLValidator
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Feeder


class FeederSerializer(serializers.ModelSerializer):
    connection_url = serializers.CharField(
        max_length=500, validators=[URLValidator(schemes=["http", "https"])]
    )

    def validate_connection_url(self, value):
        address = urlsplit(value)
        if address.username is not None or address.query or address.fragment:
            raise serializers.ValidationError(
                "Enter a feeder URL without credentials, a query, or a fragment."
            )
        return value

    def update(self, instance, validated_data):
        # A settings edit must preserve snack timestamps written concurrently.
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save(update_fields=list(validated_data))
        return instance

    class Meta:
        model = Feeder
        fields = ["id", "name", "connection_url", "last_demo_snack"]
        read_only_fields = ["id", "last_demo_snack"]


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
        self.save_feeder(serializer, owner=self.request.user)

    def perform_update(self, serializer):
        self.save_feeder(serializer)

    def save_feeder(self, serializer, **kwargs):
        try:
            with transaction.atomic():
                serializer.save(**kwargs)
        except IntegrityError:
            name = serializer.validated_data.get("name")
            conflicts = self.get_queryset().filter(name__iexact=name)
            if serializer.instance is not None:
                conflicts = conflicts.exclude(pk=serializer.instance.pk)
            if name and conflicts.exists():
                raise serializers.ValidationError(
                    {"name": ["You already have a feeder with this name."]}
                ) from None
            raise

    @action(detail=True, methods=["post"], url_path="demo-snack")
    def demo_snack(self, request, pk=None):
        feeder = self.get_object()
        feeder.last_demo_snack = timezone.now()
        feeder.save(update_fields=["last_demo_snack"])
        return Response(self.get_serializer(feeder).data)
