from django.conf import settings
from django.db import models
from django.db.models.functions import Lower


class Feeder(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=48)
    connection_url = models.URLField(max_length=500, blank=True)
    last_demo_snack = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["pk"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"), "owner", name="unique_feeder_name_per_owner"
            )
        ]
