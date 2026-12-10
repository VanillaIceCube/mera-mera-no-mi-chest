from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Feeder


class FeederTests(APITestCase):
    def test_feeders_and_snacks_are_private_to_each_account(self):
        owner = get_user_model().objects.create_user(
            username="owner", email="owner@example.test"
        )
        other = get_user_model().objects.create_user(
            username="other", email="other@example.test"
        )
        self.assertEqual(self.client.get("/api/feeders/").status_code, 401)
        self.client.force_authenticate(owner)
        kitchen = {"name": " Kitchen ", "connection_url": "http://kitchen-feeder.local"}
        response = self.client.post("/api/feeders/", kitchen)
        self.assertEqual(response.status_code, 201)
        feeder = response.data
        self.assertEqual(feeder["name"], "Kitchen")
        self.assertIsNone(feeder["last_demo_snack"])
        self.assertEqual(
            self.client.post(
                "/api/feeders/", {**kitchen, "name": "kitchen"}
            ).status_code,
            400,
        )
        snack_url = f"/api/feeders/{feeder['id']}/demo-snack/"
        self.assertIsNotNone(self.client.post(snack_url).data["last_demo_snack"])
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get("/api/feeders/").data, [])
        self.assertEqual(self.client.post(snack_url).status_code, 404)
        detail = f"/api/feeders/{feeder['id']}/"
        self.assertEqual(self.client.patch(detail, {"name": "Mine"}).status_code, 404)
        self.assertEqual(self.client.delete(detail).status_code, 404)
        self.assertEqual(self.client.post("/api/feeders/", kitchen).status_code, 201)
        self.assertIsNone(Feeder.objects.get(owner=other).last_demo_snack)

    def test_manage_existing_units_and_validate_addresses(self):
        owner = get_user_model().objects.create_user(username="owner")
        self.client.force_authenticate(owner)
        kitchen = Feeder.objects.create(owner=owner, name="Kitchen")
        porch = Feeder.objects.create(owner=owner, name="Porch")
        detail = f"/api/feeders/{kitchen.pk}/"
        self.assertEqual(self.client.get("/api/feeders/").data[0]["connection_url"], "")
        for url in [
            "",
            "not-a-url",
            "ftp://kitchen.local",
            "http://user:secret@kitchen.local",
        ]:
            with self.subTest(url=url):
                payload = {"name": "Office", "connection_url": url}
                self.assertEqual(
                    self.client.post("/api/feeders/", payload).status_code, 400
                )
        self.assertEqual(self.client.patch(detail, {"name": "porch"}).status_code, 400)
        timestamp = self.client.post(f"{detail}demo-snack/").data["last_demo_snack"]
        payload = {"name": "Galley", "connection_url": "http://192.168.1.42:8080"}
        updated = self.client.patch(detail, payload)
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["last_demo_snack"], timestamp)
        self.assertEqual(
            self.client.get("/api/feeders/").data[0]["connection_url"],
            payload["connection_url"],
        )
        self.assertEqual(self.client.delete(detail).status_code, 204)
        self.assertEqual(
            [unit["id"] for unit in self.client.get("/api/feeders/").data], [porch.pk]
        )
