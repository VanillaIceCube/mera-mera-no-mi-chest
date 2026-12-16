import asyncio
import base64
import json
import re
import uuid
from datetime import timedelta

from asgiref.sync import sync_to_async
from django.contrib.auth.hashers import check_password, make_password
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
    AcknowledgmentSerializer,
    FeederSerializer,
    PairFeederSerializer,
)

POLL_SECONDS = 20
CHECK_INTERVAL = 0.5
COMMAND_LIFETIME = timedelta(seconds=15)


def command_details(command_id, expires_at):
    return {"id": command_id.hex, "expires_at": int(expires_at.timestamp())}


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
        try:
            with transaction.atomic():
                serializer.save(owner=self.request.user)
        except IntegrityError:
            if not self.get_queryset().exists():
                raise
            raise serializers.ValidationError(
                {"name": ["You already have a feeder. Edit it or delete it first."]}
            ) from None

    @action(detail=True, methods=["post"])
    def pair(self, request, pk=None):
        feeder = self.get_object()
        if not request.is_secure():
            return Response({"detail": "Pairing requires HTTPS."}, status=403)

        options = PairFeederSerializer(data=request.data)
        options.is_valid(raise_exception=True)
        password_hash = make_password(options.validated_data["password"])
        with transaction.atomic():
            device, _ = FeederDevice.objects.get_or_create(feeder=feeder)
            targets = FeederDevice.objects.filter(pk=device.pk)
            if not options.validated_data["rotate"]:
                targets = targets.filter(password_hash="")
            saved = targets.update(
                password_hash=password_hash,
                command_id=None,
                expires_at=None,
                delivered=False,
                acknowledged=False,
            )
        if not saved:
            return Response(
                {"detail": "Already paired. Confirm a password change."}, status=409
            )
        return Response(status=204, headers={"Cache-Control": "no-store"})

    @action(detail=True, methods=["get", "post"])
    def blink(self, request, pk=None):
        return self.command(request, "blink")

    @action(detail=True, methods=["get", "post"])
    def dispense(self, request, pk=None):
        return self.command(request, "dispense")

    def command(self, request, kind):
        feeder = self.get_object()
        devices = FeederDevice.objects.filter(feeder=feeder).exclude(password_hash="")
        device = devices.first()
        if device is None:
            return Response({"detail": "Pair this feeder first."}, status=409)

        if request.method != "POST":
            data = {"status": "idle"}
            if device.command == kind and device.command_id:
                data["status"] = device.command_status()
                data.update(command_details(device.command_id, device.expires_at))
                if kind == "dispense" and device.acknowledged:
                    feeder.refresh_from_db(fields=["last_snack_at"])
                    data["last_snack_at"] = feeder.last_snack_at
            return Response(data, headers={"Cache-Control": "no-store"})

        now = timezone.now()
        command_id = uuid.uuid4()
        expires_at = (now + COMMAND_LIFETIME).replace(microsecond=0)

        # Only one of two simultaneous requests can claim the command slot.
        available = Q(command_id=None) | Q(acknowledged=True) | Q(expires_at__lte=now)
        queued = devices.filter(available).update(
            command=kind,
            command_id=command_id,
            expires_at=expires_at,
            delivered=False,
            acknowledged=False,
        )
        if not queued:
            return Response({"detail": "A command is already pending."}, status=409)

        data = command_details(command_id, expires_at)
        data["status"] = "pending"
        return Response(data, status=202)


async def authenticated_device(request):
    # Device credentials never authenticate a browser session.
    scheme, _, credentials = request.headers.get("Authorization", "").partition(" ")
    if not request.is_secure() or scheme.lower() != "basic":
        return None
    try:
        decoded = base64.b64decode(credentials, validate=True).decode("utf-8")
        feeder_id, password = decoded.split(":", 1)
    except ValueError:
        return None
    if (
        not re.fullmatch(r"[1-9][0-9]{0,17}", feeder_id)
        or not 12 <= len(password) <= 128
    ):
        return None

    devices = FeederDevice.objects.filter(feeder_id=feeder_id)
    device = await devices.afirst()
    if not device or not device.password_hash:
        return None
    # Run the expensive password check once, off the event loop.
    if not await sync_to_async(check_password, thread_sensitive=False)(
        password, device.password_hash
    ):
        return None
    return device


@csrf_exempt
@require_POST
@never_cache
async def poll(request):
    board = await authenticated_device(request)
    if board is None:
        return HttpResponse(status=403)
    # A long poll would tie up a synchronous WSGI worker.
    if not isinstance(request, ASGIRequest):
        return HttpResponse("Long polling requires ASGI.", status=503)

    # A password change also invalidates a poll already in flight.
    devices = FeederDevice.objects.filter(
        pk=board.pk, password_hash=board.password_hash
    )
    loop = asyncio.get_running_loop()
    deadline = loop.time() + POLL_SECONDS
    while True:
        device = await devices.afirst()
        if device is None:
            return HttpResponse(status=403)
        if not device.delivered and device.command_status() == "pending":
            # The password or the command may change between reading and claiming it.
            claimed = await devices.filter(
                command_id=device.command_id, delivered=False, expires_at__gt=Now()
            ).aupdate(delivered=True)
            if claimed:
                data = command_details(device.command_id, device.expires_at)
                data["command"] = device.command
                return JsonResponse(data)

        remaining = deadline - loop.time()
        if remaining <= 0:
            return HttpResponse(status=204)
        await asyncio.sleep(min(CHECK_INTERVAL, remaining))


@csrf_exempt
@require_POST
@never_cache
async def acknowledge(request):
    board = await authenticated_device(request)
    if board is None:
        return HttpResponse(status=403)
    if request.content_type != "application/json":
        return HttpResponse(status=415)
    try:
        payload = json.loads(request.body)
    except (ValueError, RecursionError):
        return HttpResponse(status=400)
    acknowledgment = AcknowledgmentSerializer(data=payload)
    if not acknowledgment.is_valid():
        return HttpResponse(status=400)

    accepted = await sync_to_async(confirm_command)(
        board, acknowledgment.validated_data
    )
    return HttpResponse(status=204 if accepted else 409)


def confirm_command(board, receipt):
    kind = "blink" if receipt["result"] == "blinked" else "dispense"
    matching = FeederDevice.objects.filter(
        pk=board.pk,
        password_hash=board.password_hash,
        command=kind,
        command_id=receipt["id"],
        delivered=True,
        expires_at__gt=Now(),
    )
    with transaction.atomic():
        if not matching.filter(acknowledged=False).update(acknowledged=True):
            # A retry after a lost response must not record a second snack.
            return matching.filter(acknowledged=True).exists()
        if kind == "dispense":
            Feeder.objects.filter(pk=board.pk).update(last_snack_at=Now())
    return True
