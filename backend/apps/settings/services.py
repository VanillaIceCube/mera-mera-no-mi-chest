from rest_framework import serializers

from .models import Settings


class SettingsSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, dict) and data.keys() - self.fields.keys():
            raise serializers.ValidationError(
                {"non_field_errors": ["Unknown account setting."]}
            )
        return super().to_internal_value(data)


def get_settings(user):
    preferences = Settings.objects.filter(user=user).first() or Settings()
    return SettingsSerializer(preferences).data


def update_settings(user, data):
    serializer = SettingsSerializer(data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    preferences, _ = Settings.objects.update_or_create(
        user=user, defaults=serializer.validated_data
    )
    return SettingsSerializer(preferences).data
