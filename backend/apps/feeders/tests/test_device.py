import asyncio
import base64
import uuid
from datetime import timedelta
from unittest.mock import patch

from asgiref.sync import async_to_sync
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import check_password, make_password
from django.test import AsyncClient, AsyncRequestFactory, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from ..models import Feeder, FeederDevice
from ..views import poll


def board_auth(feeder_id, password):
    credentials = base64.b64encode(f"{feeder_id}:{password}".encode()).decode()
    return f"Basic {credentials}"


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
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
        self.password = "galley: fern & sky"
        self.auth = board_auth(self.feeder.pk, self.password)
        self.pair = self.client.post(
            self.url + "pair/", {"password": self.password}, format="json", secure=True
        )
        self.assertEqual(self.pair.status_code, 204)

    def queue(self):
        response = self.client.post(self.url + "blink/", secure=True)
        self.assertEqual(response.status_code, 202)
        return response.data["id"]

    def poll(self, auth=None):
        return async_to_sync(self.board.post)(
            "/api/device/poll/",
            secure=True,
            headers={"Authorization": auth or self.auth},
        )

    def ack(self, command, auth=None, result="blinked"):
        return async_to_sync(self.board.post)(
            "/api/device/ack/",
            {"id": command, "result": result},
            content_type="application/json",
            secure=True,
            headers={"Authorization": auth or self.auth},
        )

    def test_pairing_is_private_and_rotation_invalidates_outstanding_work(self):
        self.assertIn("no-store", self.pair["Cache-Control"])
        self.assertEqual(self.pair.content, b"")
        stored = FeederDevice.objects.get().password_hash
        self.assertTrue(check_password(self.password, stored))
        feeders = self.client.get("/api/feeders/").data
        self.assertTrue(feeders[0]["paired"])
        self.assertNotIn(self.password, str(feeders))
        self.assertNotIn(stored, str(feeders))
        url = self.url + "pair/"
        replacement = {"password": "garden-chest-123"}
        self.assertEqual(self.client.post(url, replacement).status_code, 403)
        self.assertEqual(
            self.client.post(url, replacement, secure=True).status_code, 409
        )
        self.queue()
        rotated = self.client.post(
            url, {**replacement, "rotate": True}, format="json", secure=True
        )
        self.assertEqual(rotated.status_code, 204)
        self.assertEqual(self.poll().status_code, 403)
        self.assertEqual(self.client.get(self.url + "blink/").data["status"], "idle")
        self.queue()
        self.assertEqual(
            self.poll(board_auth(self.feeder.pk, replacement["password"])).status_code,
            200,
        )

    def test_invalid_token_cannot_replace_a_working_credential(self):
        for password in ("", "short", " " * 16, "a" * 129, "12345678901234"):
            response = self.client.post(
                self.url + "pair/",
                {"password": password, "rotate": True},
                format="json",
                secure=True,
            )
            self.assertEqual(response.status_code, 400)
            self.assertNotIn("password", str(response.data["password"]).lower())
        self.queue()
        self.assertEqual(self.poll().status_code, 200)

    def test_former_token_pairing_needs_setup(self):
        FeederDevice.objects.update(password_hash="")
        self.assertFalse(self.client.get("/api/feeders/").data[0]["paired"])
        self.assertEqual(self.client.post(self.url + "blink/").status_code, 409)
        self.assertEqual(self.poll().status_code, 403)
        response = self.client.post(
            self.url + "pair/",
            {"password": self.password},
            secure=True,
        )
        self.assertEqual(response.status_code, 204)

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

    async def test_board_requires_tls_and_a_feeder_password(self):
        for header in (
            "",
            "Basic !!!",
            "Device " + "0" * 64,
            board_auth(self.feeder.pk, "wrong password"),
            board_auth("bad", self.password),
        ):
            for endpoint in ("poll", "ack"):
                response = await self.board.post(
                    f"/api/device/{endpoint}/",
                    secure=True,
                    headers={"Authorization": header},
                )
                self.assertEqual(response.status_code, 403)
        insecure = await self.board.post(
            "/api/device/poll/", headers={"Authorization": self.auth}
        )
        self.assertEqual(insecure.status_code, 403)

    def test_reading_status_does_not_queue_a_blink(self):
        url = self.url + "blink/"
        self.assertEqual(self.client.head(url).status_code, 200)
        self.assertEqual(self.client.get(url).data, {"status": "idle"})
        self.assertIsNone(FeederDevice.objects.get().command_id)

    def test_overlapping_polls_deliver_only_once(self):
        self.queue()

        async def overlap():
            headers = {"Authorization": self.auth}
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

    def test_dispense_records_only_a_matching_receipt_once(self):
        url = self.url + "dispense/"
        prior = self.feeder.last_snack_at
        response = self.client.post(url, secure=True)
        self.assertEqual(response.status_code, 202)
        command = response.data["id"]
        self.assertEqual(self.client.post(url, secure=True).status_code, 409)
        self.assertEqual(
            self.client.post(self.url + "blink/", secure=True).status_code, 409
        )
        self.assertEqual(self.ack(command, result="received").status_code, 409)
        self.assertEqual(self.poll().json()["command"], "dispense")
        self.assertEqual(self.ack(command, result="blinked").status_code, 409)
        self.assertEqual(self.client.get(url).data["status"], "pending")
        self.assertEqual(self.client.get(self.url + "blink/").data["status"], "idle")
        self.feeder.refresh_from_db()
        self.assertEqual(self.feeder.last_snack_at, prior)
        self.assertEqual(self.ack(command, result="received").status_code, 204)
        self.feeder.refresh_from_db()
        confirmed = self.feeder.last_snack_at
        self.assertGreater(confirmed, prior)
        status = self.client.get(url).data
        self.assertEqual(status["status"], "acknowledged")
        self.assertEqual(status["last_snack_at"], confirmed)
        self.assertEqual(self.ack(command, result="received").status_code, 204)
        self.feeder.refresh_from_db()
        self.assertEqual(self.feeder.last_snack_at, confirmed)
        self.queue()

    def test_dispense_timeout_preserves_snack_history(self):
        url = self.url + "dispense/"
        command = self.client.post(url, secure=True).data["id"]
        self.assertEqual(self.poll().status_code, 200)
        FeederDevice.objects.update(expires_at=timezone.now())
        self.assertEqual(self.ack(command, result="received").status_code, 409)
        self.assertEqual(self.client.get(url).data["status"], "timed_out")
        self.assertEqual(Feeder.objects.get().last_snack_at, self.feeder.last_snack_at)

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
        owner = get_user_model().objects.create_user(
            username="other", email="other@example.test"
        )
        other = Feeder.objects.create(owner=owner, name="Porch")
        self.client.force_authenticate(owner)
        url = f"/api/feeders/{other.pk}/"
        self.assertEqual(self.client.post(url + "blink/", secure=True).status_code, 409)
        self.client.post(url + "pair/", {"password": self.password}, secure=True)
        auth = board_auth(other.pk, self.password)
        self.client.force_authenticate(self.owner)
        command = self.queue()
        with patch("apps.feeders.views.POLL_SECONDS", 0):
            self.assertEqual(self.poll(auth).status_code, 204)
        self.assertEqual(self.poll().status_code, 200)
        self.assertEqual(self.ack(command, auth).status_code, 409)

    def start_poll(self):
        # The Django test client shares a thread for sync middleware and test DB
        # operations. Call the async view directly for changes during a poll.
        request = AsyncRequestFactory().post(
            "/api/device/poll/",
            secure=True,
            headers={"Authorization": self.auth},
        )
        return asyncio.create_task(poll(request))

    async def test_password_change_ends_an_open_poll(self):
        with patch("apps.feeders.views.CHECK_INTERVAL", 0.02):
            waiting = self.start_poll()
            await asyncio.sleep(0.1)
            self.assertFalse(waiting.done())
            await FeederDevice.objects.aupdate(
                password_hash=make_password("replacement-test")
            )
            response = await asyncio.wait_for(waiting, timeout=2)
            self.assertEqual(response.status_code, 403)

    async def test_long_poll_wakes_for_new_work_and_cancels_cleanly(self):
        with patch("apps.feeders.views.CHECK_INTERVAL", 0.02):
            waiting = self.start_poll()
            await asyncio.sleep(0.05)
            self.assertFalse(waiting.done())
            command = uuid.uuid4()
            expires_at = timezone.now() + timedelta(seconds=15)
            await FeederDevice.objects.aupdate(
                command_id=command, expires_at=expires_at
            )
            response = await asyncio.wait_for(waiting, timeout=2)
            self.assertJSONEqual(
                response.content,
                {
                    "command": "blink",
                    "id": command.hex,
                    "expires_at": int(expires_at.timestamp()),
                },
            )
            waiting = self.start_poll()
            await asyncio.sleep(0.05)
            waiting.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await waiting
