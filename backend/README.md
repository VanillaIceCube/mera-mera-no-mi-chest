# 🐍 Mera Mera no Mi Chest backend

Django manages Sabo’s feeders, snack history, accounts, notifications and feedback.

## 🧭 Structure

Start at the project URL configuration to trace a request to its Django app. The architecture guide lists folder owners and test locations. [Root routes](config/urls.py) · [Backend layout](../docs/ARCHITECTURE.md#backend)

Each account can have one private feeder. `GET /api/feeders/` returns an empty list or one feeder with its ID, name, pairing state and last snack time. Create it with `POST /api/feeders/` and `{"name":"Kitchen"}`. Rename it with `PATCH /api/feeders/{id}/`. A second create returns 400. The Nano connects to the server, so Django needs no address for the feeder.

Before applying migration 0005, resolve any accounts with multiple feeders with their owners. The migration stops before changing those records. It preserves the feeder ID, name and snack time, removes the old URL and requires boards using the original `DEVICE_TOKEN` to pair again with a feeder ID and token.

| To change | Start here |
| --- | --- |
| Account registration, login or password recovery | [Authentication](apps/authentication/) |
| Recipient notifications | [Notifications](apps/notifications/) |
| Public feedback publishing, private historical reports and staff review | [Feedback app](apps/feedback/) · [Setup and review](../docs/FEEDBACK.md) |
| Runtime settings and mail | [Django settings](config/settings.py) |

## 💻 Local development

Install uv, then synchronize the locked Python 3.12 project from the repository root:

```powershell
uv sync --locked --project backend
uv run --locked --project backend python backend/manage.py migrate
uv run --locked --project backend uvicorn config.asgi:application --app-dir backend --port 8000 --reload --no-proxy-headers
```

Uvicorn serves REST in both modes. Set `DJANGO_MCP_ENABLED=1` to enable MCP as well. For Docker hot reload, follow the [deployment guide](../deploy/README.md).

## ⚙️ Configuration

Local runs load `backend/.env` and use `backend/db.sqlite3` unless `DJANGO_SQLITE_PATH` overrides it. WhiteNoise serves static files. [Django settings](config/settings.py)

| Setting | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG` | A stable local key keeps sessions valid across restarts. Production requires a nonblank secret with `DJANGO_DEBUG=0`. |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated accepted hosts. |
| `DJANGO_CORS_ALLOWED_ORIGINS`, `DJANGO_CSRF_TRUSTED_ORIGINS` | Explicit frontend origins, including the port during development. |
| `DJANGO_FRONTEND_BASE_URL` | Browser redirects and password-reset links. |
| `DJANGO_EMAIL_BACKEND`, `DJANGO_DEFAULT_FROM_EMAIL` | Delivery backend and sender. |
| `DJANGO_EMAIL_HOST`, `DJANGO_EMAIL_PORT`, `DJANGO_EMAIL_USE_TLS` | SMTP configuration when using an SMTP backend. |
| `DJANGO_EMAIL_HOST_USER`, `DJANGO_EMAIL_HOST_KEY`, `DJANGO_EMAIL_TIMEOUT` | Delivery credentials and timeout; keep credentials out of source control. |

## 🗺️ API routes

<a id="feeder-led-test"></a>

### 💡 Feeder pairing and commands

Use a test instance of Django served over HTTPS through **ASGI**. From the repository root, apply migrations and start the existing Uvicorn entry point. This example binds to loopback for a local HTTPS reverse proxy.

```powershell
uv run --locked --project backend python backend/manage.py migrate
uv run --locked --project backend uvicorn config.asgi:application --app-dir backend --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Set `DJANGO_ALLOWED_HOSTS` to the test hostname and `DJANGO_TRUSTED_PROXY_IPS` to the proxy’s exact IP in `backend/.env` before starting. The proxy must overwrite `X-Forwarded-Proto` with the actual scheme, preserve the original host, and allow at least 30 seconds for a response. Use a hostname and certificate trusted by the Nano. For a remote board use a reachable HTTPS test server with debug disabled and a private Django secret key. The Docker images use Uvicorn even with MCP disabled. Django’s `runserver` uses WSGI and returns 503 for long polls.

**Pair once.** In your API client, sign in with `POST /auth/login/`. Use `Authorization: Bearer <access>` for the owner requests below. Find the feeder ID with `GET /api/feeders/`. Replace `1` with that ID.

| Owner request | Result |
| --- | --- |
| `POST /api/feeders/1/pair/` with `{"password":"<feeder token>"}` | Saves a salted hash and returns 204. A second pairing returns 409. |
| `POST /api/feeders/1/pair/` with `{"password":"<new token>","rotate":true}` | Replaces the token, invalidates the old poll and clears any pending test. Upload the updated sketch. |
| `POST /api/feeders/1/blink/` | Ask the Nano to blink its built-in LED. A blink never records a snack. |
| `POST /api/feeders/1/dispense/` | Send a snack request. Only a matching receipt updates `last_snack_at`. The current sketch has no motor control. |
| `GET /api/feeders/1/blink/` or `GET /api/feeders/1/dispense/` | Check the status for that action. Match the returned ID to the one from the POST. |

Each feeder has one command slot. POST returns 202 with an ID and expiry or 409 if a command is pending or the board is unpaired. GET returns `idle` if the slot is empty or holds the other action. Otherwise the status is `pending`, `acknowledged` or `timed_out`. A timeout means no receipt arrived in time. Check the board before sending a new request.

**Run a test.** After [uploading the sketch](../firmware/README.md), run the following in PowerShell with your test origin and account access token.

```powershell
$base = 'https://feeder-test.example.com/api/feeders/1'
$auth = @{ Authorization = "Bearer $env:SABO_ACCESS_TOKEN" }
$test = Invoke-RestMethod -Method Post -Uri "$base/blink/" -Headers $auth
$test
Invoke-RestMethod -Method Get -Uri "$base/blink/" -Headers $auth
```

Repeat the GET while pending. Each command expires after about 15 seconds.

**Board requests** use HTTP Basic authentication over HTTPS. The username is the numeric feeder ID. The feeder token (12–128 printable characters) goes in the Basic authentication password field. The pairing API keeps the `password` key for compatibility. The server never returns the saved token. The `paired` field means the owner has set a token. Run an LED test to check that the board can reach the server.

- `POST /api/device/poll/` holds one empty request for up to 20 seconds. Django checks for work every half second. A 204 means poll again. A 200 delivers a `blink` or `dispense` command once, for example `{"command":"blink","id":"a1835c8eabe54f528866bbddf9603722","expires_at":1800000000}`. Expiry is in Unix seconds.
- `POST /api/device/ack/` accepts JSON such as `{"id":"a1835c8eabe54f528866bbddf9603722","result":"blinked"}`. Send `blinked` for a blink and `received` for a dispense request. A matching, delivered, unexpired command returns 204. Repeating a receipt does not change the timestamp again. Stale or unrelated IDs return 409. Invalid credentials return 403.

<a id="-authentication-api"></a>

### Authentication API

| POST endpoint | Request body | Success |
| --- | --- | --- |
| `/auth/register/` | `email`, `password`, optional `username` | `access`, `refresh`, `username`, `email` and a confirmation message. |
| `/auth/login/` | `email` or `username`, plus `password` | `access`, `refresh`, `username` and `email`. |
| `/auth/refresh/` | `refresh` | A new access token. |
| `/auth/forgot-password/` | `email` | The same confirmation for known and unknown accounts. |
| `/auth/reset-password/` | `uid`, `token`, `password` | Sets the new password for a valid link. |

Account requests normalize email and preserve password whitespace. Invalid credential or reset-link types return HTTP 400. Registration validates the password against the prospective user and rejects duplicate identities. Account creation and session issuance commit together. Reset validates the new password against the existing user. [Routes](apps/authentication/urls.py) · [Serializers](apps/authentication/serializers.py) · [Views](apps/authentication/views.py) · [Account tests](apps/authentication/tests/)

<a id="-notification-api"></a>

### Notification API

All `/api/` endpoints require a JWT access token. Notification querysets are
always scoped to the authenticated recipient.

- `GET /api/notifications/`
- `PATCH /api/notifications/{id}/` with `{"is_read": true}` or
  `{"is_read": false}`
- `DELETE /api/notifications/{id}/`
- `PATCH /api/notifications/mark-all-read/`
- `DELETE /api/notifications/clear-all/`

Admin and API changes record the first read time and clear it on unread.
Repeated reads keep the original time. Unrelated edits leave both fields alone.
There is no historical backfill. An explicit API read with a missing time
records when the read was requested. Marking unread clears a stray timestamp.

Bulk mark-read and clear operations run in atomic transactions and accept empty
recipient lists. Authentication and recipient scoping apply to both actions.

Notifications retain a generic event type, title, message, optional actor, and
optional frontend `target_path`. Use a relative path to a page in this app.

### Account settings API

Opening Settings reads `GET /api/settings/` with the signed-in user's JWT. Mera has no account preferences yet, so the response is `{}`. Reading defaults leaves the database untouched. An explicit `PATCH /api/settings/` with `{}` creates or reuses that account's settings record. Unsupported fields and non-object payloads return HTTP 400.

## ✉️ Email

Local development keeps Django's console backend. Resend API delivery uses the
maintained `django-anymail` backend pinned in [pyproject.toml](pyproject.toml).

```env
DJANGO_EMAIL_BACKEND=anymail.backends.resend.EmailBackend
DJANGO_EMAIL_HOST_KEY=<resend-api-key>
DJANGO_EMAIL_TIMEOUT=10
DJANGO_DEFAULT_FROM_EMAIL=<sender-on-a-verified-domain>
```

The existing key becomes `ANYMAIL["RESEND_API_KEY"]` only when nonblank. Existing
SMTP/custom backend selectors remain configurable; known historical Resend class
paths map to the maintained backend without retaining an application wrapper.
Only outbound sending is configured: no webhook routes or optional `svix` package.

The startup integer timeout maps to `ANYMAIL["REQUESTS_TIMEOUT"]`: values in
`0 < seconds <= 30` are honored; out-of-range values use the safe 10-second default.
Malformed integers still fail startup visibly. API debug output is explicitly off,
and the requests session adds no automatic retries. A timeout may occur after
provider acceptance, so retries need a separately designed idempotency policy.

Operational failures retain `fail_silently` and successful-message counts.
Anymail deliberately raises configuration errors (including a missing API key)
even in silent mode, before HTTP. Password reset catches failures and keeps the
same generic response for known and unknown accounts. Its log message contains
no exception text/traceback, provider body, recipients, credentials or reset tokens.
Anymail exceptions can carry provider data: do not log exception representations
or enable `DEBUG_API_REQUESTS`. Provider acceptance does not prove inbox delivery.

Project-owned configuration and mocked provider-boundary tests live in
`config/tests/`; authentication retains real reset-call privacy regressions.
Plain text, HTML, reply-to, cc and bcc use Anymail's maintained serialization.

## 🔌 MCP integration

The optional MCP profile provides a connection check, scoped account settings and public GitHub feedback. [MCP guide](apps/mcp/README.md#application-tools)

<a id="checks"></a>

## 🧪 Checks

Use Django’s test runner from the repository root with the explicit `backend` label. Keep regression cases with the app or configuration they exercise. [Backend file placement](../docs/ARCHITECTURE.md#backend)

Notification API tests remain in `apps/notifications/tests/`. The default profile
keeps MCP disabled; run the enabled profile described in the MCP guide as well.

From the repository root:

```powershell
uv run --locked --project backend python backend/manage.py test backend
uv run --locked --project backend ruff check backend
uv run --locked --project backend ruff format backend --check
uv run --locked --project backend python backend/manage.py makemigrations --check --dry-run
```

## 🛠️ Maintenance

Maintain the Python 3.12 constraint in `pyproject.toml`; declare dependencies
in `pyproject.toml` and commit `uv.lock`. Use `uv add --project backend <package>`
or `uv lock --project backend --upgrade-package <package>` for deliberate changes,
then `uv sync --locked --project backend`. CI and Docker consume the same lockfile. Django uses its default test runner and secure password hashing; focused tests may
override hashing within their own test scope.
See [Docker dependency maintenance](../deploy/README.md#development-dependency-reproducibility).

## 🚀 Production

Mera’s production hostname is `sabo.judeandrewalaba.com`. The deployment guide owns host settings, proxy trust and release acceptance. [Production releases](../deploy/README.md#-production-releases) · [Release checks](../deploy/README.md#release-checks)
