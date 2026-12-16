import json
import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

from apps.mcp.framework.config import oauth_settings

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
if not SECRET_KEY.strip():
    if not DEBUG:
        raise ImproperlyConfigured("DJANGO_SECRET_KEY is required when DJANGO_DEBUG=0.")
    SECRET_KEY = (
        "mera-mera-no-mi-chest-local-development-key-change-before-production-2026"
    )

ALLOWED_HOSTS = ["localhost", "127.0.0.1", "mera-mera-no-mi-chest.localhost"]

extra_hosts = os.getenv("DJANGO_ALLOWED_HOSTS")
if extra_hosts:
    ALLOWED_HOSTS.extend(extra_hosts.split(","))

# ASGI validates the actual proxy peer before accepting forwarded metadata.
SECURE_PROXY_SSL_HEADER = None
USE_X_FORWARDED_HOST = False
TRUSTED_PROXY_IPS = [
    address.strip()
    for address in os.getenv("DJANGO_TRUSTED_PROXY_IPS", "").split(",")
    if address.strip()
]
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG

FRONTEND_BASE_URL = os.getenv(
    "DJANGO_FRONTEND_BASE_URL", "http://mera-mera-no-mi-chest.localhost:3000"
).rstrip("/")


INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    "anymail",
    "apps.authentication",
    "apps.notifications",
    "apps.feedback",
    "apps.feeders",
    "apps.settings",
]


MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
]


local_origins = [
    "http://localhost:3000",
    "http://mera-mera-no-mi-chest.localhost:3000",
    "http://mera-mera-no-mi-chest.localhost:3001",
    "https://mera-mera-no-mi-chest.localhost",
    "https://mera-mera-no-mi-chest.localhost:8443",
]
CORS_ALLOWED_ORIGINS = local_origins.copy()

extra_origins = os.getenv("DJANGO_CORS_ALLOWED_ORIGINS")
if extra_origins:
    CORS_ALLOWED_ORIGINS.extend(extra_origins.split(","))

CSRF_TRUSTED_ORIGINS = local_origins.copy()

extra_csrf_origins = os.getenv("DJANGO_CSRF_TRUSTED_ORIGINS")
if extra_csrf_origins:
    CSRF_TRUSTED_ORIGINS.extend(extra_csrf_origins.split(","))


REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
}


PUBLIC_FEEDBACK_ENABLED = os.getenv("DJANGO_PUBLIC_FEEDBACK_ENABLED", "0") == "1"
FEEDBACK_APP_NAME = "Mera Mera no Mi Chest"
FEEDBACK_GITHUB_APP_ID = os.getenv("CLERK_KENT_APP_ID", "")
FEEDBACK_GITHUB_PRIVATE_KEY = os.getenv("CLERK_KENT_PRIVATE_KEY", "").replace(
    "\\n", "\n"
)
# The release builder encodes the multiline PEM as a single JSON string.
if os.getenv("CLERK_KENT_PRIVATE_KEY_JSON"):
    FEEDBACK_GITHUB_PRIVATE_KEY = json.loads(os.environ["CLERK_KENT_PRIVATE_KEY_JSON"])
elif (
    DEBUG
    and not FEEDBACK_GITHUB_PRIVATE_KEY
    and os.getenv("CLERK_KENT_PRIVATE_KEY_FILE")
):
    FEEDBACK_GITHUB_PRIVATE_KEY = Path(
        os.environ["CLERK_KENT_PRIVATE_KEY_FILE"]
    ).read_text(encoding="utf-8")
FEEDBACK_GITHUB_BOT = "clerk-kent-bookkeeper[bot]"
FEEDBACK_APP_VERSION = os.getenv("DJANGO_FEEDBACK_APP_VERSION", "")[:64]
FEEDBACK_REPOSITORY = os.getenv("DJANGO_FEEDBACK_REPOSITORY", "").strip()

ROOT_URLCONF = "config.urls"


TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.environ.get("DJANGO_SQLITE_PATH") or BASE_DIR / "db.sqlite3",
    }
}


AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


AUTH_USER_MODEL = "authentication.User"


# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True


STATIC_URL = "static/"

STATIC_ROOT = BASE_DIR / "staticfiles"


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Email
EMAIL_BACKEND = (
    os.getenv("DJANGO_EMAIL_BACKEND")
    or "django.core.mail.backends.console.EmailBackend"
)
EMAIL_HOST = os.getenv("DJANGO_EMAIL_HOST") or "smtp.resend.com"
EMAIL_PORT = int(os.getenv("DJANGO_EMAIL_PORT") or "587")
EMAIL_USE_TLS = os.getenv("DJANGO_EMAIL_USE_TLS", "1") == "1"
EMAIL_HOST_USER = os.getenv("DJANGO_EMAIL_HOST_USER") or "resend"
EMAIL_HOST_PASSWORD = os.getenv("DJANGO_EMAIL_HOST_KEY", "")
EMAIL_TIMEOUT = int(os.getenv("DJANGO_EMAIL_TIMEOUT") or "10")
ANYMAIL = {
    "REQUESTS_TIMEOUT": EMAIL_TIMEOUT if 0 < EMAIL_TIMEOUT <= 30 else 10,
    "DEBUG_API_REQUESTS": False,
}
if EMAIL_HOST_PASSWORD.strip():
    ANYMAIL["RESEND_API_KEY"] = EMAIL_HOST_PASSWORD
DEFAULT_FROM_EMAIL = (
    os.getenv("DJANGO_DEFAULT_FROM_EMAIL") or "mera-mera-no-mi-chest@example.com"
)


# Optional MCP has no routes, OAuth tables or application tools unless explicitly enabled.
MCP_ENABLED = os.getenv("DJANGO_MCP_ENABLED", "0") == "1"
MCP_NAME = "Mera Mera no Mi Chest"
MCP_BASE_URL = os.getenv("DJANGO_MCP_BASE_URL", "http://localhost:8000").rstrip("/")
MCP_RESOURCE_URL = f"{MCP_BASE_URL}/mcp"
MCP_SERVER_FACTORY = (
    os.getenv("DJANGO_MCP_SERVER_FACTORY") or "apps.mcp.tools.server.create_server"
)
MCP_CONSENT_SALT = "mera-mera-no-mi-chest.mcp.consent"
MCP_FEEDBACK_SCOPE = "mera-mera-no-mi-chest:feedback"
MCP_REQUIRED_SCOPES = ["mera-mera-no-mi-chest:connect"]
MCP_SETTINGS_SCOPE = "mera-mera-no-mi-chest:settings"
OAUTH2_PROVIDER = oauth_settings(
    base_url=MCP_BASE_URL,
    scopes={
        MCP_FEEDBACK_SCOPE: "Post your feedback publicly on GitHub Issues",
        "mera-mera-no-mi-chest:connect": "Check this connection; no application data access",
        MCP_SETTINGS_SCOPE: "Read and update your account settings",
    },
    required_scopes=MCP_REQUIRED_SCOPES,
)

INSTALLED_APPS += ["apps.mcp.framework"]
if MCP_ENABLED:
    INSTALLED_APPS += ["oauth2_provider"]
