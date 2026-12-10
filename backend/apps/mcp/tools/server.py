"""Register the template's connection, settings and feedback tools."""

from asgiref.sync import sync_to_async
from django.conf import settings
from mcp.server.auth.middleware.auth_context import get_access_token
from mcp.types import CallToolResult, TextContent, ToolAnnotations

from apps.mcp.framework.errors import ConnectionPermissionDenied, connection_error
from apps.mcp.framework.oauth import resolve_token
from apps.mcp.framework.server import create_server as create_framework_server
from apps.settings import services

from .feedback import register_feedback_tools
from .schemas import AccountSettings


async def call_settings(service, *args):
    access = get_access_token()
    scopes = [*settings.MCP_REQUIRED_SCOPES, settings.MCP_SETTINGS_SCOPE]

    def execute():
        if access is None:
            raise ConnectionPermissionDenied("Connect your account.")
        token = resolve_token(access.token)
        if not set(scopes).issubset(token.scope.split()):
            raise ConnectionPermissionDenied(
                "Settings permission is required.", "insufficient_scope"
            )
        return service(token.user, *args)

    try:
        return await sync_to_async(execute, thread_sensitive=True)()
    except ConnectionPermissionDenied as error:
        return connection_error(error, scopes)


def create_server():
    server = create_framework_server(
        instructions="Check the connection or access the connected user's account settings. "
        "The template currently defines no preference fields."
    )

    async def validate_settings_arguments(context, call_next):
        # The SDK otherwise drops undeclared arguments before calling the tool.
        if context.method == "tools/call" and context.params:
            name = context.params.get("name")
            if name in {"get_settings", "update_settings"} and context.params.get(
                "arguments"
            ):
                return CallToolResult(
                    is_error=True,
                    content=[
                        TextContent(type="text", text="This tool accepts no arguments.")
                    ],
                )
        return await call_next(context)

    server.middleware.append(validate_settings_arguments)

    @server.tool(
        annotations=ToolAnnotations(
            readOnlyHint=True,
            destructiveHint=False,
            idempotentHint=True,
            openWorldHint=False,
        ),
        structured_output=True,
        meta={
            "securitySchemes": [
                {"type": "oauth2", "scopes": settings.MCP_REQUIRED_SCOPES}
            ]
        },
    )
    async def connection_status() -> dict[str, bool]:
        """Confirm this authenticated MCP connection without reading application data."""
        return {"connected": True}

    settings_meta = {
        "securitySchemes": [
            {
                "type": "oauth2",
                "scopes": [*settings.MCP_REQUIRED_SCOPES, settings.MCP_SETTINGS_SCOPE],
            }
        ]
    }

    @server.tool(
        annotations=ToolAnnotations(
            readOnlyHint=True,
            destructiveHint=False,
            idempotentHint=True,
            openWorldHint=False,
        ),
        structured_output=True,
        meta=settings_meta,
    )
    async def get_settings() -> AccountSettings:
        """Read your account settings. The template currently returns an empty object."""
        return await call_settings(services.get_settings)

    @server.tool(
        annotations=ToolAnnotations(
            readOnlyHint=False,
            destructiveHint=False,
            idempotentHint=True,
            openWorldHint=False,
        ),
        structured_output=True,
        meta=settings_meta,
    )
    async def update_settings() -> AccountSettings:
        """Save your empty account settings. Repeating the call preserves the same record."""
        return await call_settings(services.update_settings, {})

    register_feedback_tools(server)
    return server
