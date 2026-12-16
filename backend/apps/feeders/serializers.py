from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Feeder


class AcknowledgmentSerializer(serializers.Serializer):
    id = serializers.RegexField(r"\A[0-9a-f]{32}\Z", trim_whitespace=False)
    result = serializers.ChoiceField(choices=["blinked", "received"])


class PairFeederSerializer(serializers.Serializer):
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        min_length=12,
        max_length=128,
    )
    rotate = serializers.BooleanField(default=False)

    def validate_password(self, value):
        if len(value.strip()) < 12 or not value.isprintable():
            raise serializers.ValidationError("Use at least 12 printable characters.")
        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(
                "Choose a less predictable feeder token or use Generate."
            ) from error
        return value


class FeederSerializer(serializers.ModelSerializer):
    paired = serializers.SerializerMethodField()

    class Meta:
        model = Feeder
        fields = ["id", "name", "paired", "last_snack_at"]
        read_only_fields = ["id", "last_snack_at"]

    def get_paired(self, feeder):
        device = getattr(feeder, "feederdevice", None)
        return bool(device and device.password_hash)

    def validate(self, attrs):
        if "connection_url" in self.initial_data:
            raise serializers.ValidationError("Feeder URLs are no longer supported.")
        return attrs

    def update(self, instance, validated_data):
        # A settings edit must preserve snack timestamps written concurrently.
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save(update_fields=validated_data.keys())
        return instance
