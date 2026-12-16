from django.contrib.auth import get_user_model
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

        payload = {"name": " Kitchen ", "connection_url": "http://kitchen-feeder.local"}
        created = self.client.post("/api/feeders/", payload)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["name"], "Kitchen")
        self.assertIsNone(created.data["last_snack_at"])
        self.assertEqual(Feeder.objects.get(owner=other).pk, created.data["id"])

    def test_duplicate_names_ignore_case_on_create_and_edit(self):
        porch = Feeder.objects.create(owner=self.owner, name="Porch")
        payload = {"name": "kitchen", "connection_url": "http://porch.local"}
        created = self.client.post("/api/feeders/", payload)
        edited = self.client.patch(f"/api/feeders/{porch.pk}/", payload)
        for response in (created, edited):
            self.assertEqual(response.status_code, 400)
            self.assertEqual(
                response.data["name"], ["You already have a feeder with this name."]
            )

    def test_new_feeders_require_an_http_address_without_secrets_or_fragments(self):
        for url in [
            "",
            "not-a-url",
            "ftp://kitchen.local",
            "http://user:secret@kitchen.local",
            "https://kitchen.local/?token=example",
            "http://kitchen.local/#fragment",
        ]:
            with self.subTest(url=url):
                payload = {"name": "Office", "connection_url": url}
                response = self.client.post("/api/feeders/", payload)
                self.assertEqual(response.status_code, 400)
                self.assertIn("connection_url", response.data)

    def test_dispense_records_a_server_timestamp_for_only_the_selected_feeder(self):
        porch = Feeder.objects.create(owner=self.owner, name="Porch")
        response = self.client.post(f"{self.detail}dispense/")
        self.assertEqual(response.status_code, 200)
        self.kitchen.refresh_from_db()
        porch.refresh_from_db()
        self.assertIsNotNone(self.kitchen.last_snack_at)
        self.assertIsNone(porch.last_snack_at)
        self.assertEqual(response.data, FeederSerializer(self.kitchen).data)

    def test_existing_feeder_can_get_an_address_without_losing_snack_history(self):
        self.assertEqual(self.client.get("/api/feeders/").data[0]["connection_url"], "")
        snack = self.client.post(f"{self.detail}dispense/")
        self.assertIsNotNone(snack.data["last_snack_at"])
        payload = {"name": "Galley", "connection_url": "http://192.168.1.42:8080"}
        updated = self.client.patch(self.detail, payload)
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["last_snack_at"], snack.data["last_snack_at"])
        self.kitchen.refresh_from_db()
        self.assertEqual(self.kitchen.name, payload["name"])
        self.assertEqual(self.kitchen.connection_url, payload["connection_url"])

    def test_edit_started_before_a_snack_preserves_the_new_timestamp(self):
        edit = FeederSerializer(self.kitchen, data={"name": "Galley"}, partial=True)
        edit.is_valid(raise_exception=True)
        snack = self.client.post(f"{self.detail}dispense/")
        edit.save()
        saved = self.client.get("/api/feeders/").data[0]
        self.assertEqual(saved["last_snack_at"], snack.data["last_snack_at"])

    def test_delete_only_removes_the_selected_feeder(self):
        porch = Feeder.objects.create(owner=self.owner, name="Porch")
        self.assertEqual(self.client.delete(self.detail).status_code, 204)
        remaining = self.client.get("/api/feeders/").data
        self.assertEqual([feeder["id"] for feeder in remaining], [porch.pk])
