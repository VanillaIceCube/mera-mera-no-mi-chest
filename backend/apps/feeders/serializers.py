from urllib.parse import urlsplit

from rest_framework import serializers

from .models import Feeder


class BlinkAcknowledgmentSerializer(serializers.Serializer):
    id = serializers.RegexField(r"\A[0-9a-f]{32}\Z", trim_whitespace=False)
    result = serializers.ChoiceField(choices=["blinked"])


class PairFeederSerializer(serializers.Serializer):
    rotate = serializers.BooleanField(default=False)


class FeederSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feeder
        fields = ["id", "name", "connection_url", "last_snack_at"]
        read_only_fields = ["id", "last_snack_at"]
        # Older feeders can have no address. New addresses must be nonempty.
        extra_kwargs = {"connection_url": {"required": True, "allow_blank": False}}

    def validate_connection_url(self, value):
        address = urlsplit(value)
        if address.scheme not in {"http", "https"}:
            raise serializers.ValidationError("Enter a valid URL.")
        if address.username is not None or address.query or address.fragment:
            raise serializers.ValidationError(
                "Enter a feeder URL without credentials, a query, or a fragment."
            )
        return value

    def update(self, instance, validated_data):
        # A settings edit must preserve snack timestamps written concurrently.
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save(update_fields=validated_data.keys())
        return instance
