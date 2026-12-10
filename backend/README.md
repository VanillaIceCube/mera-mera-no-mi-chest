# 🐍 Mera Mera no Mi Chest backend

The Django backend provides the shared account, password recovery and notification APIs used by the template’s applications.

## 🧭 Structure

Start at the project URL configuration to trace a request to its Django app. The architecture guide lists folder owners and test locations. [Root routes](config/urls.py) · [Backend layout](../docs/ARCHITECTURE.md#backend)

Signed-in users manage their own feeders at `/api/feeders/`. Creating a feeder requires a name and an HTTP or HTTPS `connection_url`, such as `http://kitchen-feeder.local`. Existing feeders keep their names and snack history and can be assigned a URL through Edit feeder. The snack action currently records a timestamp locally. Saving the URL does not contact the device.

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
uv run --locked --project backend python backend/manage.py runserver 8000
```

For Docker hot reload, follow the [deployment guide](../deploy/README.md).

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

<a id="-authentication-api"></a>

### Authentication API

| POST endpoint | Request body | Success |
| --- | --- | --- |
| `/auth/register/` | `email`, `password`, optional `username` | `access`, `refresh`, `username`, `email` and a confirmation message. |
| `/auth/login/` | `email` or `username`, plus `password` | `access`, `refresh`, `username` and `email`. |
| `/auth/refresh/` | `refresh` | A new access token. |
| `/auth/forgot-password/` | `email` | The same confirmation for known and unknown accounts. |
| `/auth/reset-password/` | `uid`, `token`, `password` | Sets the new password for a valid link. |

Account requests normalize email and preserve password whitespace. Invalid credential or reset-link types return HTTP 400. Registration validates the password against the prospective user and rejects duplicate identities. Account creation, required onboarding and session issuance commit together. Reset validates the new password against the existing user. [Routes](apps/authentication/urls.py) · [Serializers](apps/authentication/serializers.py) · [Views](apps/authentication/views.py) · [Account tests](apps/authentication/tests/)

<a id="-notification-api"></a>

### Notification API

All `/api/` endpoints require a JWT access token. Notification querysets are
always scoped to the authenticated recipient.

- `POST /api/notifications/sample/` creates a fixed Calendar notification for the authenticated recipient.
- `GET /api/notifications/`
- `PATCH /api/notifications/{id}/` with `{"is_read": true}` or
  `{"is_read": false}`
- `DELETE /api/notifications/{id}/`
- `PATCH /api/notifications/mark-all-read/`
- `DELETE /api/notifications/clear-all/`

Bulk mark-read and clear operations run in atomic transactions and accept empty
recipient lists. Authentication and recipient scoping apply to both actions.

Notifications retain a generic event type, title, message, optional actor, and
optional frontend `target_path`. Future application apps can create them
without depending on a template-owned domain model.

### Account settings API

Opening Settings reads `GET /api/settings/` with the signed-in user's JWT. The template has no product preferences, so the response is `{}`. Reading defaults leaves the database untouched. An explicit `PATCH /api/settings/` with `{}` creates or reuses that account's settings record. Unsupported fields and non-object payloads return HTTP 400.

## ✉️ Email

The authenticated `GET /auth/email-preview/` endpoint renders the same password-reset subject and body with an inert example URL. The showcase reads this preview without generating a reset token or sending mail.

Local development keeps Django's console backend. Resend API delivery uses the
maintained `django-anymail==15.2` backend:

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

The template provides an example release configuration for adopting apps. The deployment guide owns host settings, proxy trust and release acceptance. [Production releases](../deploy/README.md#-production-releases) · [Release checks](../deploy/README.md#release-checks)
