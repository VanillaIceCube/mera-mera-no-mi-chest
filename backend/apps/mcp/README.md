# 🔌 Mera Mera no Mi Chest MCP

FullStackTemplate provides the shared MCP transport and OAuth framework used by Notoli, MacroMapper and [Mera Mera no Mi Chest](https://github.com/VanillaIceCube/mera-mera-no-mi-chest). Its optional application registry exposes a connection check, account settings and public feedback.

## 🧭 Structure

| Folder | What it owns |
| --- | --- |
| [`framework/`](framework/) | [Shared OAuth and transport](#framework) |
| [`tools/`](tools/) | [Application tools and permissions](#application-tools) |
| [`chatgpt/`](chatgpt/) | [Connection manifests and branding](#chatgpt) |

<a id="framework-files"></a>

See the [MCP file-placement guide](../../../docs/ARCHITECTURE.md#mcp) when adding a module and [Checks](#-checks) when testing a change.

<a id="framework"></a>

## 🧱 Shared framework

FullStackTemplate maintains OAuth consent, discovery, token verification, Streamable HTTP and the ASGI lifecycle. Each app runs this framework behind Infrastructure’s gateway with its own accounts, client registrations, grants and tools. `create_server(instructions=...)` uses the app’s `MCP_BASE_URL` issuer and `MCP_RESOURCE_URL` resource. Record the reviewed template commit and each app’s adoption in the tracking issue.

Only `DJANGO_MCP_ENABLED=1` enables discovery, OAuth and MCP transport. ASGI still validates the proxy for ordinary REST traffic when MCP is off. All local profiles default to off. Production enables MCP in MacroMapper and Notoli. [Application profile](../../README.md#-mcp-integration) · [Client setup and branding](#chatgpt)

### Connection failures

Connection failures discovered during a tool invocation return a sanitized MCP
error with `_meta["mcp/www_authenticate"]`, the local protected-resource metadata
URL, `invalid_token` or `insufficient_scope`, and the operation's required scopes.
Expired/revoked connections can reconnect; object ownership or membership denials
do not request a new grant. HTTP authentication still rejects invalid credentials
before tool dispatch. Exception bodies, tokens and record identifiers never enter
these challenges. App-owned `permissions.py` defines scopes and live principal
checks; `framework/oauth.py` retains the OAuth lifecycle.

### Enabling a derived application

The template ships the Python dependencies with MCP disabled. Enable the backend profile and run migrations against an isolated development database before registering a client:

```sh
export DJANGO_MCP_ENABLED=1
export DJANGO_MCP_BASE_URL=http://localhost:8000
uv run --locked --project backend python backend/manage.py migrate
uv run --locked --project backend python backend/manage.py createapplication public authorization-code \
  --client-id mera-mera-no-mi-chest-chatgpt --name 'FullStackTemplate for ChatGPT' \
  --redirect-uris 'https://client.example/callback'
cd backend
uv run --locked uvicorn config.asgi:application --port 8000 --no-proxy-headers
```

Use a public authorization-code client with S256 PKCE and authentication method `none`. Set an app-specific client ID and name, leave the ChatGPT client secret blank and keep consent enabled. Dynamic registration is disabled. For multiple callbacks, put the exact reviewed HTTPS URLs in `--redirect-uris` separated by spaces. The runtime rejects credentials, fragments and wildcards even if registration accepted the URI. [Toolkit registration command](https://django-oauth-toolkit.readthedocs.io/en/latest/management_commands.html)

Check the success message and the saved entry in Django admin. The command can exit successfully after a duplicate ID or invalid callback leaves the database unchanged. Edit an existing registration explicitly in admin.

Set `DJANGO_FRONTEND_BASE_URL` to the browser origin. The frontend reads this backend’s public OAuth resource metadata to discover whether MCP is enabled. The template production profile leaves MCP off.

The default registry is `apps.mcp.tools.server.create_server`. A derived application can select a different registry with `DJANGO_MCP_SERVER_FACTORY`. [Template tools](#application-tools)

For real adoption, configure an application-owned factory returning
`create_server(instructions=...)`, explicitly declare OAuth scopes and required
scopes, and register tools with typed inputs/outputs, bounded results, accurate
read/write/destructive/idempotent annotations and OAuth scope metadata. Resolve
the current OAuth token's user and check scope, ownership and current membership
for every operation. Never trust a user ID supplied by a caller. Transport
authentication alone does not establish object permissions. Validate consequential
writes and application-specific mutation controls in the application service; keep REST behavior aligned.

### Browser consent and credentials

Browser GET `/auth/mcp/authorize/` redirects to React `/connections/authorize`
with the original OAuth query. Login preserves only validated local connection
destinations. Consent shows the client, signed-in identity and every requested
permission; Allow/Cancel submits a signed, account-bound request valid for ten
minutes. JWTs stay in sessionStorage/header, never URLs. `/connections` lists
current-account access/refresh grants, including pending authorization codes,
and revokes them transactionally. Cookie authentication and posted user IDs cannot
grant access. Revocation is rechecked against the database on every MCP request.
Token resolution with an omitted or blank scope still requires the first
configured `MCP_REQUIRED_SCOPES` entry; it never skips scope authorization. An
explicit scope must be present in the live grant. The transport also requires
every configured baseline scope before accepting an MCP request.

Applications may configure `MCP_ACTION_APPROVAL_HANDLER` with an app-owned callable
`(user, reference, decision=None)` in an existing service module. It must return a
complete JSON preview and lock/check actor, preparation, live grant and exact state
inside the framework transaction before applying `allow`/`cancel`.
`GET/POST /auth/mcp/action-approval/` accepts only the app user's JWT. Signed tickets
bind user, opaque reference and exact preview digest for five minutes; POST
rechecks under the same transaction. Unconfigured applications return 404.
MacroMapper and Notoli each configure their own approval handler. FullStackTemplate leaves the hook unconfigured. The existing React action mode renders complete safe-text
previews and explicit decisions; credentials/tickets never enter URLs.

OAuth tokens are distinct from REST JWTs. The provider requires the exact `/mcp`
resource, S256 PKCE and state; authorization codes expire in 120 seconds, access
tokens in one hour, and refresh tokens in 30 days. Refresh rotates with reuse
protection and cannot escalate scope. Stored access tokens are hashed. Keep
tokens, codes, tickets, private configuration and credentials out of logs/results.
Operators can schedule expired-token cleanup with Django OAuth Toolkit.

### Hosting and readiness

Production requires an HTTPS origin in `DJANGO_MCP_BASE_URL`, correct frontend,
host/CORS/CSRF origins, a strong independent Django secret and
`uv run --locked --project backend python backend/manage.py check --deploy`. MCP uses ASGI, one worker for SQLite,
stateless JSON Streamable HTTP, a 64 KiB request limit and lifespan-managed SDK
sessions. Preserve the exact `/mcp` path; `/mcp/` is a different URL. The transport
validates Host/Origin and rejects REST JWTs as MCP credentials.

Keep the backend on a private network. Set `DJANGO_TRUSTED_PROXY_IPS` to the reviewed gateway IPs. The ASGI wrapper strips untrusted forwarded headers and Django ignores forwarded host/proto headers. Route `/mcp`, discovery and OAuth through the gateway. Before release, check the app’s issuer, protected resource and unauthenticated 401 challenge. [Production MCP settings](../../../deploy/README.md#production-mcp)

<a id="application-tools"></a>

## 🧰 Application tools

`get_feedback_board` uses the baseline grant to return the configured public GitHub board. When publishing is disabled, its repository and URL are null. To use `post_feedback`, grant `mera-mera-no-mi-chest:feedback` and confirm the user wants the exact description posted publicly. Pass the discovered repository, kind, description and a new submission UUID. Reuse the same UUID and arguments on retry. The tool returns the issue number and URL. Both the form and MCP share a ten-submission hourly limit per account.

`connection_status` checks the baseline `mera-mera-no-mi-chest:connect` grant. Both `get_settings` and `update_settings` additionally require consent to `mera-mera-no-mi-chest:settings`. Both accept zero arguments and return `{}` while the template defines no preference fields. An explicit update saves the connected user's settings record. Repeating it is safe. These tools share the account service with the [REST endpoint](../../README.md#account-settings-api).

<a id="chatgpt"></a>

## 💬 ChatGPT connection and branding

### Prepare a derived application

Replace `app.example.com`, the client ID, scopes, name, slug and artwork in the starter files. Register the app’s tools and permissions, enable the HTTPS deployment and register the callback supplied by ChatGPT. Review the listing metadata before packaging. [Enable an application](#enabling-a-derived-application)

<a id="-files"></a>

### Connection files

- [`plugin.json`](chatgpt/plugin.json): starter listing metadata and presentation.
- [`mcp.json`](chatgpt/mcp.json): predefined public OAuth client and the connection, settings and public feedback permissions requested during consent.
- [`assets/logo.svg`](chatgpt/assets/logo.svg): FullStackTemplate's layered-code mark; derived applications should supply their own branding.

The folder contains source metadata and artwork only. There are no local package
or listing builders. Its `.gitignore` excludes ZIP exports and account-specific
`.app.json` files.

<a id="-verification"></a>

<a id="checks"></a>

## 🧪 Checks

From `backend/`, run the ordinary suite and the enabled framework profile on an isolated database.

```sh
DJANGO_MCP_ENABLED=0 uv run --locked python manage.py test
DJANGO_MCP_ENABLED=1 DJANGO_MCP_BASE_URL=http://localhost:8000 uv run --locked python manage.py test apps.mcp.framework apps.mcp.tools
```

The framework tests cover discovery/initialization/sample calls, absent/invalid
credentials, REST-JWT rejection, token expiry/resource/scope/revocation, S256 code
exchange and refresh rotation, account-bound consent, foreign-account revocation,
pending grants, exact client registration and sanitized reconnect challenges.

Run the frontend checks with the connection UI enabled when changing consent or revocation. [Frontend checks](../../../frontend/README.md#-checks)
