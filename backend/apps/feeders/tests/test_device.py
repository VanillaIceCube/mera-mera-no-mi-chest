import asyncio
import uuid
from datetime import timedelta
from unittest.mock import patch

from asgiref.sync import async_to_sync
from django.contrib.auth import get_user_model
from django.test import AsyncClient, AsyncRequestFactory
from django.utils import timezone
from rest_framework.test import APITestCase

from ..models import Feeder, FeederDevice
from ..views import poll


class DeviceTests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(
            username="sabo", email="sabo@example.test"
        )
        self.client.force_authenticate(self.owner)
        self.feeder = Feeder.objects.create(
            owner=self.owner, name="Kitchen", last_snack_at=timezone.now()
        )
        self.url = f"/api/feeders/{self.feeder.pk}/"
        self.board = AsyncClient()
        self.pair = self.client.post(self.url + "pair/", {}, format="json", secure=True)
        self.token = self.pair.data["token"]

    def queue(self):
        response = self.client.post(self.url + "blink/", secure=True)
        self.assertEqual(response.status_code, 202)
        return response.data["id"]

    def poll(self, token=None):
        return async_to_sync(self.board.post)(
            "/api/device/poll/",
            secure=True,
            headers={"Authorization": f"Device {token or self.token}"},
        )

    def ack(self, command, token=None, result="blinked"):
        return async_to_sync(self.board.post)(
            "/api/device/ack/",
            {"id": command, "result": result},
            content_type="application/json",
            secure=True,
            headers={"Authorization": f"Device {token or self.token}"},
        )

    def test_pairing_is_private_and_rotation_invalidates_outstanding_work(self):
        self.assertIn("no-store", self.pair["Cache-Control"])
        self.assertNotEqual(FeederDevice.objects.get().token_digest, self.token)
        feeders = self.client.get("/api/feeders/")
        self.assertEqual(feeders.status_code, 200)
        self.assertNotIn(self.token, str(feeders.data))
        self.assertNotIn("token_digest", str(feeders.data))
        self.assertEqual(self.client.post(self.url + "pair/").status_code, 403)
        self.assertEqual(
            self.client.post(self.url + "pair/", secure=True).status_code, 409
        )
        self.queue()
        rotated = self.client.post(
            self.url + "pair/", {"rotate": True}, format="json", secure=True
        )
        self.assertNotEqual(self.token, rotated.data["token"])
        self.assertEqual(self.poll().status_code, 403)
        self.assertEqual(self.client.get(self.url + "blink/").data["status"], "idle")

    def test_only_the_owner_can_manage_the_board(self):
        self.client.force_authenticate(None)
        for suffix in ("pair/", "blink/"):
            self.assertEqual(
                self.client.post(self.url + suffix, secure=True).status_code, 401
            )
        other = get_user_model().objects.create_user(
            username="other", email="other@example.test"
        )
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get(self.url + "blink/").status_code, 404)
        for suffix in ("pair/", "blink/"):
            self.assertEqual(
                self.client.post(self.url + suffix, secure=True).status_code, 404
            )

    async def test_board_requires_tls_and_a_device_token(self):
        for header in ("", "Bearer " + self.token, "Device " + "0" * 64):
            for endpoint in ("poll", "ack"):
                response = await self.board.post(
                    f"/api/device/{endpoint}/",
                    secure=True,
                    headers={"Authorization": header},
                )
                self.assertEqual(response.status_code, 403)
        insecure = await self.board.post(
            "/api/device/poll/", headers={"Authorization": "Device " + self.token}
        )
        self.assertEqual(insecure.status_code, 403)

    def test_reading_status_does_not_queue_a_blink(self):
        url = self.url + "blink/"
        self.assertEqual(self.client.head(url).status_code, 200)
        self.assertEqual(self.client.get(url).data, {"status": "idle"})
        self.assertIsNone(FeederDevice.objects.get().blink_id)

    def test_overlapping_polls_deliver_only_once(self):
        self.queue()

        async def overlap():
            headers = {"Authorization": f"Device {self.token}"}
            return await asyncio.gather(
                self.board.post("/api/device/poll/", secure=True, headers=headers),
                self.board.post("/api/device/poll/", secure=True, headers=headers),
            )

        with patch("apps.feeders.views.POLL_SECONDS", 0):
            responses = async_to_sync(overlap)()
        self.assertCountEqual([r.status_code for r in responses], [200, 204])

    def test_delivery_alone_does_not_confirm_a_blink(self):
        command = self.queue()
        self.assertEqual(
            self.client.post(self.url + "blink/", secure=True).status_code, 409
        )
        self.assertEqual(self.ack(command).status_code, 409)

        delivered = self.poll()
        self.assertEqual(delivered.status_code, 200)
        self.assertEqual(delivered.json()["command"], "blink")
        self.assertEqual(delivered.json()["id"], command)
        self.assertIn("no-store", delivered["Cache-Control"])
        self.assertEqual(self.client.get(self.url + "blink/").data["status"], "pending")

    def test_ack_must_match_the_delivered_blink_and_can_be_retried(self):
        command = self.queue()
        self.assertEqual(self.poll().status_code, 200)
        self.assertEqual(self.ack("invalid").status_code, 400)
        self.assertEqual(self.ack(command, result="failed").status_code, 400)
        self.assertEqual(self.ack(uuid.uuid4().hex).status_code, 409)
        self.assertEqual(self.client.get(self.url + "blink/").data["status"], "pending")
        for _ in range(2):
            self.assertEqual(self.ack(command).status_code, 204)
        status = self.client.get(self.url + "blink/").data
        self.assertEqual(status["id"], command)
        self.assertEqual(status["status"], "acknowledged")
        self.assertEqual(Feeder.objects.get().last_snack_at, self.feeder.last_snack_at)
        self.assertNotEqual(self.queue(), command)
        self.assertEqual(self.ack(command).status_code, 409)

    def test_expired_commands_are_never_delivered_or_accepted(self):
        for delivered in (False, True):
            command = self.queue()
            if delivered:
                self.assertEqual(self.poll().status_code, 200)
            FeederDevice.objects.update(
                expires_at=timezone.now() - timedelta(seconds=1)
            )
            with patch("apps.feeders.views.POLL_SECONDS", 0):
                self.assertEqual(self.poll().status_code, 204)
            self.assertEqual(self.ack(command).status_code, 409)
            self.assertEqual(
                self.client.get(self.url + "blink/").data["status"], "timed_out"
            )

    def test_second_board_cannot_claim_or_acknowledge_first_board_command(self):
        other = Feeder.objects.create(owner=self.owner, name="Porch")
        url = f"/api/feeders/{other.pk}/"
        self.assertEqual(self.client.post(url + "blink/", secure=True).status_code, 409)
        token = self.client.post(url + "pair/", secure=True).data["token"]
        command = self.queue()
        with patch("apps.feeders.views.POLL_SECONDS", 0):
            self.assertEqual(self.poll(token).status_code, 204)
        self.assertEqual(self.poll().status_code, 200)
        self.assertEqual(self.ack(command, token).status_code, 409)

    async def test_long_poll_wakes_for_new_work_and_cancels_cleanly(self):
        # Exercise cancellation at the async view boundary. The Django test
        # client shares one thread for sync middleware and test DB operations.
        def start_poll():
            request = AsyncRequestFactory().post(
                "/api/device/poll/",
                secure=True,
                headers={"Authorization": "Device " + self.token},
            )
            return asyncio.create_task(poll(request))

        with patch("apps.feeders.views.CHECK_INTERVAL", 0.02):
            waiting = start_poll()
            await asyncio.sleep(0.05)
            self.assertFalse(waiting.done())
            command = uuid.uuid4()
            expires_at = timezone.now() + timedelta(seconds=15)
            await FeederDevice.objects.aupdate(blink_id=command, expires_at=expires_at)
            response = await asyncio.wait_for(waiting, timeout=2)
            self.assertJSONEqual(
                response.content,
                {
                    "command": "blink",
                    "id": command.hex,
                    "expires_at": int(expires_at.timestamp()),
                },
            )
            waiting = start_poll()
            await asyncio.sleep(0.05)
            waiting.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await waiting
