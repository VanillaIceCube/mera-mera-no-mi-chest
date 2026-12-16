from django.conf import settings
from django.db import models
from django.utils import timezone


class Feeder(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=48)
    last_snack_at = models.DateTimeField(null=True, blank=True)


class FeederDevice(models.Model):
    """One paired board and at most one outstanding command per feeder."""

    feeder = models.OneToOneField(Feeder, primary_key=True, on_delete=models.CASCADE)
    password_hash = models.CharField(max_length=128, default="")
    command = models.CharField(max_length=8, default="blink")
    command_id = models.UUIDField(null=True)
    expires_at = models.DateTimeField(null=True)
    delivered = models.BooleanField(default=False)
    acknowledged = models.BooleanField(default=False)

    def command_status(self):
        if self.command_id is None:
            return "idle"
        if self.acknowledged:
            return "acknowledged"
        if self.expires_at <= timezone.now():
            return "timed_out"
        return "pending"
