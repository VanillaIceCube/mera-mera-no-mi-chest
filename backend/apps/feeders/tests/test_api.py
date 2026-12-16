from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APITestCase

from ..models import Feeder
from ..serializers import FeederSerializer


class FeederTests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(
            username="owner", email="owner@example.test"
        )
        self.client.force_authenticate(self.owner)
        self.kitchen = Feeder.objects.create(owner=self.owner, name="Kitchen")
        self.detail = f"/api/feeders/{self.kitchen.pk}/"

    def test_anonymous_requests_require_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/feeders/").status_code, 401)

    def test_another_account_cannot_access_the_feeder_or_its_snacks(self):
        other = get_user_model().objects.create_user(
            username="other", email="other@example.test"
        )
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get("/api/feeders/").data, [])
        self.assertEqual(self.client.post(f"{self.detail}dispense/").status_code, 404)
        self.assertEqual(
            self.client.patch(self.detail, {"name": "Mine"}).status_code, 404
        )
        self.assertEqual(self.client.delete(self.detail).status_code, 404)

        payload = {"name": " Kitchen "}
        created = self.client.post("/api/feeders/", payload)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["name"], "Kitchen")
        self.assertIsNone(created.data["last_snack_at"])
        self.assertEqual(Feeder.objects.get(owner=other).pk, created.data["id"])

    def test_one_feeder_per_owner_even_with_different_names(self):
        response = self.client.post("/api/feeders/", {"name": "Porch"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("already have a feeder", str(response.data))
        with self.assertRaises(IntegrityError), transaction.atomic():
            Feeder.objects.create(owner=self.owner, name="Porch")

    def test_create_and_edit_require_only_a_name(self):
        self.assertEqual(self.client.delete(self.detail).status_code, 204)
        self.assertEqual(
            self.client.post("/api/feeders/", {"name": " "}).status_code, 400
        )
        response = self.client.post("/api/feeders/", {"name": "Kitchen"})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.data), {"id", "name", "paired", "last_snack_at"})
        self.assertFalse(response.data["paired"])
        url = f"/api/feeders/{response.data['id']}/"
        self.assertEqual(self.client.post(url + "dispense/").status_code, 409)
        updated = self.client.patch(url, {"name": "Galley"})
        self.assertEqual(updated.status_code, 200)
        self.assertIsNone(updated.data["last_snack_at"])
        self.assertEqual(updated.data["name"], "Galley")

    def test_obsolete_url_is_rejected(self):
        response = self.client.patch(
            self.detail, {"connection_url": "http://old.local"}
        )
        self.assertEqual(response.status_code, 400)

    def test_edit_started_before_a_snack_preserves_the_new_timestamp(self):
        edit = FeederSerializer(self.kitchen, data={"name": "Galley"}, partial=True)
        edit.is_valid(raise_exception=True)
        Feeder.objects.filter(pk=self.kitchen.pk).update(last_snack_at=timezone.now())
        snack = self.client.get("/api/feeders/").data[0]
        edit.save()
        saved = self.client.get("/api/feeders/").data[0]
        self.assertEqual(saved["last_snack_at"], snack["last_snack_at"])
