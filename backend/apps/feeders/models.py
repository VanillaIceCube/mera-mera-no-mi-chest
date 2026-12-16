from django.conf import settings
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone


class Feeder(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=48)
    connection_url = models.URLField(max_length=500, blank=True)
    last_snack_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["pk"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"), "owner", name="unique_feeder_name_per_owner"
            )
        ]


class FeederDevice(models.Model):
    """One paired board and at most one outstanding LED test per feeder."""

    feeder = models.OneToOneField(Feeder, primary_key=True, on_delete=models.CASCADE)
    token_digest = models.CharField(max_length=64, unique=True)
    blink_id = models.UUIDField(null=True)
    expires_at = models.DateTimeField(null=True)
    delivered = models.BooleanField(default=False)
    acknowledged = models.BooleanField(default=False)

    def blink_status(self):
        if self.blink_id is None:
            return "idle"
        if self.acknowledged:
            return "acknowledged"
        if self.expires_at <= timezone.now():
            return "timed_out"
        return "pending"
