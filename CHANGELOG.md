# Changelog

## 2026-12-09

### Added

- Sabo’s Galley lets signed-in users select a feeder, save its local HTTP or HTTPS address, edit or delete it from the drawer, and record its last simulated snack.
- Initialized Mera Mera no Mi Chest from FullStackTemplate with JudeVerse CI, reviewer workflows, and issue intake.
- Linked the feedback form and MCP feedback tool to the application's Detailed Kanban View.

### Fixed

- The profile menu shows “Account” when the session has no name or email address.

### Changed

- Sign-in, registration, password recovery, navigation, and dialogs now use the Galley’s cream paper, navy borders, and warm red accents.
- The frontend guide now points to the feeder dashboard, drawer controls, and shared loading logic.
- The feedback form and MCP tool open the shared Feedback Board for issues labeled `user-feedback`.
- Clerk Kent can link Mera Mera no Mi Chest issues to related feedback across JudeVerse applications.

### Removed

- Removed PyYAML from the backend development environment.
- Removed the private feedback submission endpoint. Existing reports and approved handoffs remain available in Django admin. Public GitHub feedback is unchanged.
- The template’s example pages, including the calendar, now redirect to the feeder dashboard. The sample notification and email preview endpoints are gone.
