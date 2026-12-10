from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Settings


class AccountSettingsTests(APITestCase):
    def setUp(self):
        self.url = reverse("account-settings")
        self.user = get_user_model().objects.create_user(
            "settings-owner", email="owner@example.test"
        )

    def test_both_methods_require_authentication(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(
            self.client.patch(self.url, {}, format="json").status_code, 401
        )
        self.assertFalse(Settings.objects.exists())

    def test_reads_have_no_side_effect_and_writes_are_private_and_idempotent(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(self.client.get(self.url).json(), {})
        self.assertFalse(Settings.objects.exists())
        for _ in range(2):
            response = self.client.patch(self.url, {}, format="json")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), {})
        other = get_user_model().objects.create_user(
            "other", email="other@example.test"
        )
        self.client.force_authenticate(user=other)
        self.assertEqual(self.client.get(self.url).json(), {})
        self.assertEqual(
            list(Settings.objects.values_list("user_id", flat=True)), [self.user.pk]
        )

    def test_invalid_updates_do_not_create_settings(self):
        self.client.force_authenticate(user=self.user)
        for body in (
            '{"auto_hide_timing":"24h"}',
            '{"user":1}',
            "[]",
            '"value"',
            "null",
        ):
            with self.subTest(body=body):
                response = self.client.generic(
                    "PATCH", self.url, body, content_type="application/json"
                )
                self.assertEqual(response.status_code, 400)
        self.assertFalse(Settings.objects.exists())
