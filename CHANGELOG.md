# Changelog

## 2026-12-12

### Fixed

- Corrected the release and ticket guides to identify `env-prod` as the production branch and keep application tickets open until deployment is verified.

### Changed

- Connected Apps now shows the full client ID below each app name, with Revoke beside the name so it stays in reach on narrow screens.

## 2026-12-09

### Added

- Sabo’s Galley lets signed-in users select a feeder, save its local HTTP or HTTPS address, edit or delete it from the drawer, and record its last simulated snack.
- Initialized Mera Mera no Mi Chest from FullStackTemplate with JudeVerse CI, reviewer workflows, and issue intake.
- Linked the feedback form and MCP feedback tool to the application's Detailed Kanban View.

### Fixed

- The profile menu shows “Account” when the session has no name or email address.

### Changed

- Production uses `sabo.judeandrewalaba.com` and trusts only the gateway at `172.31.240.2`.
- `DJANGO_FEEDBACK_PUBLIC_ENABLED` now controls public feedback on its own. Background triage remains independent.
- MCP action reviews use general warnings for paid actions and display the current records without meal-specific wording.
- When MCP is off, connection links return to Sabo’s Galley. The installed app uses the Galley name and colors.
- The feeder endpoint is now `POST /api/feeders/{id}/dispense/`. It records `last_snack_at` without contacting hardware. Migration 0003 keeps existing snack times.
- Sign-in, registration, password recovery, navigation, and dialogs now use the Galley’s cream paper, navy borders, and warm red accents.
- The frontend guide now points to the feeder dashboard, drawer controls, and shared loading logic.
- The feedback form and MCP tool open the shared Feedback Board for issues labeled `user-feedback`.
- Clerk Kent can link Mera Mera no Mi Chest issues to related feedback across JudeVerse applications.

### Removed

- Removed PyYAML from the backend development environment.
- Removed the private feedback submission endpoint. Existing reports and approved handoffs remain available in Django admin. Public GitHub feedback is unchanged.
- The template’s example pages, including the calendar, now redirect to the feeder dashboard. The sample notification and email preview endpoints are gone.
