from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return (
            Notification.objects.filter(recipient=self.request.user)
            .select_related("actor")
            .order_by("-created_at", "-id")
        )

    def perform_update(self, serializer):
        is_read = serializer.validated_data.get("is_read")
        notification = serializer.instance
        if is_read is True and not notification.read_at:
            serializer.save(read_at=timezone.now())
        elif is_read is False:
            serializer.save(read_at=None)
        else:
            serializer.save()

    @action(detail=False, methods=["patch"], url_path="mark-all-read")
    def mark_all_read(self, request):
        with transaction.atomic():
            updated = (
                self.get_queryset()
                .filter(is_read=False)
                .update(is_read=True, read_at=timezone.now())
            )
        return Response({"updated": updated}, status=status.HTTP_200_OK)

    @action(detail=False, methods=["delete"], url_path="clear-all")
    def clear_all(self, request):
        with transaction.atomic():
            deleted, _ = self.get_queryset().delete()
        return Response({"deleted": deleted}, status=status.HTTP_200_OK)


class SampleNotificationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        notification = Notification.objects.create(
            recipient=request.user,
            event_type=Notification.EVENT_SYSTEM,
            title="Your sample notification",
            message="Open the calendar to choose a date.",
            target_path="/components/calendar",
        )
        return Response(
            NotificationSerializer(notification).data, status=status.HTTP_201_CREATED
        )
