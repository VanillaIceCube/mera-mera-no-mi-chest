import unittest

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.asgi import get_asgi_application
from django.test import TransactionTestCase

from apps.mcp.framework.asgi import create_application
from apps.mcp.framework.tests.helpers import make_application, make_token
from apps.settings.models import Settings


@unittest.skipUnless(settings.MCP_ENABLED, "Requires the enabled MCP profile")
class SettingsToolTests(TransactionTestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(
            "owner", email="owner@example.test"
        )
        self.application = make_application()
        self.connection = make_token(self.owner, self.application)

    async def test_settings_through_the_registered_transport(self):
        import httpx2

        app = create_application(get_asgi_application())
        async with (
            app.router.lifespan_context(app),
            httpx2.AsyncClient(
                transport=httpx2.ASGITransport(app=app),
                base_url=settings.MCP_BASE_URL,
                headers={
                    "Accept": "application/json, text/event-stream",
                    "MCP-Protocol-Version": "2025-11-25",
                    "Authorization": "Bearer framework-access",
                },
            ) as client,
        ):

            async def rpc(method, params):
                response = await client.post(
                    "/mcp",
                    json={
                        "jsonrpc": "2.0",
                        "id": 1,
                        "method": method,
                        "params": params,
                    },
                )
                self.assertEqual(response.status_code, 200, response.text)
                return response.json()["result"]

            listing = await rpc("tools/list", {})
            tools = {tool["name"]: tool for tool in listing["tools"]}
            scopes = [*settings.MCP_REQUIRED_SCOPES, settings.MCP_SETTINGS_SCOPE]
            for name in ("get_settings", "update_settings"):
                self.assertEqual(
                    tools[name]["_meta"]["securitySchemes"][0]["scopes"], scopes
                )
                self.assertEqual(
                    tools[name]["annotations"]["readOnlyHint"], name == "get_settings"
                )
                self.assertEqual(tools[name]["inputSchema"]["properties"], {})
                denied = await rpc("tools/call", {"name": name, "arguments": {}})
                self.assertTrue(denied["isError"])
                self.assertIn(
                    "insufficient_scope", denied["_meta"]["mcp/www_authenticate"][0]
                )
            self.assertFalse(await Settings.objects.aexists())

            self.connection.scope = " ".join(scopes)
            await self.connection.asave()
            read = await rpc("tools/call", {"name": "get_settings", "arguments": {}})
            self.assertEqual(read["structuredContent"], {})
            self.assertFalse(await Settings.objects.aexists())
            rejected = await rpc(
                "tools/call", {"name": "update_settings", "arguments": {"user_id": 123}}
            )
            self.assertTrue(rejected["isError"])
            self.assertFalse(await Settings.objects.aexists())
            for _ in range(2):
                saved = await rpc(
                    "tools/call", {"name": "update_settings", "arguments": {}}
                )
                self.assertEqual(saved["structuredContent"], {})
            self.assertEqual((await Settings.objects.aget()).user_id, self.owner.pk)
