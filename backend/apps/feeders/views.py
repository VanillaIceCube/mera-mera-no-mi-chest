import asyncio
import hashlib
import json
import re
import secrets
import uuid
from datetime import timedelta

from django.core.handlers.asgi import ASGIRequest
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.db.models.functions import Now
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Feeder, FeederDevice
from .serializers import (
    BlinkAcknowledgmentSerializer,
    FeederSerializer,
    PairFeederSerializer,
)

POLL_SECONDS = 20
CHECK_INTERVAL = 0.5
BLINK_LIFETIME = timedelta(seconds=15)


def blink_details(blink_id, expires_at):
    return {"id": blink_id.hex, "expires_at": int(expires_at.timestamp())}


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

    @action(detail=True, methods=["post"])
    def pair(self, request, pk=None):
        feeder = self.get_object()
        if not request.is_secure():
            return Response({"detail": "Pairing requires HTTPS."}, status=403)

        options = PairFeederSerializer(data=request.data)
        options.is_valid(raise_exception=True)
        token = secrets.token_hex(32)
        digest = hashlib.sha256(token.encode()).hexdigest()
        if options.validated_data["rotate"]:
            FeederDevice.objects.update_or_create(
                feeder=feeder,
                defaults={
                    "token_digest": digest,
                    "blink_id": None,
                    "expires_at": None,
                    "delivered": False,
                    "acknowledged": False,
                },
            )
        else:
            _, created = FeederDevice.objects.get_or_create(
                feeder=feeder, defaults={"token_digest": digest}
            )
            if not created:
                message = "Already paired. Set rotate to true to replace the token."
                return Response({"detail": message}, status=409)
        return Response({"token": token}, headers={"Cache-Control": "no-store"})

    @action(detail=True, methods=["get", "post"])
    def blink(self, request, pk=None):
        devices = FeederDevice.objects.filter(feeder=self.get_object())
        device = devices.first()
        if device is None:
            return Response({"detail": "Pair this feeder first."}, status=409)

        if request.method != "POST":
            data = {"status": device.blink_status()}
            if device.blink_id:
                data.update(blink_details(device.blink_id, device.expires_at))
            return Response(data, headers={"Cache-Control": "no-store"})

        now = timezone.now()
        blink_id = uuid.uuid4()
        expires_at = (now + BLINK_LIFETIME).replace(microsecond=0)

        # Only one of two simultaneous requests may start a test.
        available = Q(blink_id=None) | Q(acknowledged=True) | Q(expires_at__lte=now)
        queued = devices.filter(available).update(
            blink_id=blink_id,
            expires_at=expires_at,
            delivered=False,
            acknowledged=False,
        )
        if not queued:
            return Response({"detail": "A blink test is already pending."}, status=409)

        data = blink_details(blink_id, expires_at)
        data["status"] = "pending"
        return Response(data, status=202)

    @action(detail=True, methods=["post"])
    def dispense(self, request, pk=None):
        feeder = self.get_object()
        feeder.last_snack_at = timezone.now()
        feeder.save(update_fields=["last_snack_at"])
        return Response(self.get_serializer(feeder).data)


# The board authenticates with a token only. Neither endpoint uses browser cookies.
def devices_for_token(request):
    match = re.fullmatch(
        r"Device ([0-9a-f]{64})", request.headers.get("Authorization", "")
    )
    if not request.is_secure() or not match:
        return None
    digest = hashlib.sha256(match[1].encode()).hexdigest()
    return FeederDevice.objects.filter(token_digest=digest)


@csrf_exempt
@require_POST
@never_cache
async def poll(request):
    devices = devices_for_token(request)
    if devices is None:
        return HttpResponse(status=403)
    # A long request would monopolize the single synchronous Gunicorn worker.
    if not isinstance(request, ASGIRequest):
        return HttpResponse("Long polling requires ASGI.", status=503)

    loop = asyncio.get_running_loop()
    deadline = loop.time() + POLL_SECONDS
    while True:
        device = await devices.afirst()
        if device is None:
            return HttpResponse(status=403)
        if not device.delivered and device.blink_status() == "pending":
            # The token or the command may change between reading and claiming it.
            claimed = await devices.filter(
                blink_id=device.blink_id, delivered=False, expires_at__gt=Now()
            ).aupdate(delivered=True)
            if claimed:
                data = blink_details(device.blink_id, device.expires_at)
                data["command"] = "blink"
                return JsonResponse(data)

        remaining = deadline - loop.time()
        if remaining <= 0:
            return HttpResponse(status=204)
        await asyncio.sleep(min(CHECK_INTERVAL, remaining))


@csrf_exempt
@require_POST
@never_cache
async def acknowledge(request):
    devices = devices_for_token(request)
    if devices is None or not await devices.aexists():
        return HttpResponse(status=403)
    if request.content_type != "application/json":
        return HttpResponse(status=415)
    try:
        payload = json.loads(request.body)
    except (ValueError, RecursionError):
        return HttpResponse(status=400)
    acknowledgment = BlinkAcknowledgmentSerializer(data=payload)
    if not acknowledgment.is_valid():
        return HttpResponse(status=400)

    accepted = await devices.filter(
        blink_id=acknowledgment.validated_data["id"],
        delivered=True,
        expires_at__gt=Now(),
    ).aupdate(acknowledged=True)
    return HttpResponse(status=204 if accepted else 409)
