"""Signing keys and production configuration."""

import os
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase


class ProductionSecretContractTests(SimpleTestCase):
    def settings_values(self, secret):
        import os
        import runpy
        from pathlib import Path
        from unittest.mock import patch

        environment = {
            "DJANGO_DEBUG": "0",
            "DJANGO_ALLOWED_HOSTS": "app.example.com",
        }
        if secret is not None:
            environment["DJANGO_SECRET_KEY"] = secret
        with (
            patch.dict(os.environ, environment, clear=True),
            patch("dotenv.load_dotenv"),
        ):
            return runpy.run_path(
                str(Path(__file__).resolve().parents[1] / "settings.py")
            )

    def test_production_rejects_missing_empty_and_whitespace_secrets(self):
        from django.core.exceptions import ImproperlyConfigured

        for secret in (None, "", "   "):
            with self.subTest(secret=secret):
                with self.assertRaisesMessage(
                    ImproperlyConfigured, "DJANGO_SECRET_KEY is required"
                ):
                    self.settings_values(secret)

    def test_retired_script_prefix_does_not_change_root_static_urls(self):
        import runpy

        environment = {
            "DJANGO_DEBUG": "0",
            "DJANGO_SECRET_KEY": "disposable-prefix-test-key",
            "DJANGO_ALLOWED_HOSTS": "app.example.com",
            "DJANGO_FORCE_SCRIPT_NAME": "/retired",
        }
        with (
            patch.dict(os.environ, environment, clear=True),
            patch("dotenv.load_dotenv"),
        ):
            result = runpy.run_path(
                str(Path(__file__).resolve().parents[1] / "settings.py")
            )
        self.assertNotIn("FORCE_SCRIPT_NAME", result)
        self.assertEqual(result["STATIC_URL"].strip("/"), "static")

    def test_production_accepts_an_explicit_secret(self):
        value = "isolated-production-settings-contract-key"
        settings = self.settings_values(value)
        self.assertEqual(settings["SECRET_KEY"], value)
        self.assertFalse(settings["DEBUG"])
