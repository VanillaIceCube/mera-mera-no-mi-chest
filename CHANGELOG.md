# Changelog

## 2026-12-24

### Added

- Pull requests now show independent build results and a Clerk Kent review of linked issues, PR details, documentation and changelogs.

### Changed

- Issue and security alert triage now share the `AGENT_HUB_TRIAGE_*` switch, model and reasoning effort. PR review settings and API keys stay separate.
- Operators can track OpenAI usage separately for PR reviews, issue triage and security triage. Configure `CLERK_KENT_REVIEW_OPENAI_API_KEY` for reviews and `ROBOCOP_TRIAGE_OPENAI_API_KEY` for alerts.

## 2026-12-22

### Fixed

- The maintenance guide now links to Agent Hub’s AI review instructions for inspecting evidence and previewing verdicts.

### Changed

- Disabled PR reviews now skip all three reviewers and model calls. Enabled reviews publish directly. CI gates and Dependabot approval requirements still apply.
- Dependabot Policy now listens for the renamed CI orchestrator. The previous CI title is retired.

## 2026-12-21

### Changed

- All three PR reviewers now wait for the same CI checks and receive the same scan reports. AI triage and review jobs share repository read permissions.
- Use `cd-deploy.yml` and `cd-record-deployment.yml` for releases. CI and scheduled CodeQL scans now use Infrastructure’s `gate-codeql.yml`.
- Clerk Kent’s issue workflow adds opened and reopened issues to JudeVerse even when AI triage is off. Use `triage-issues.yml` for manual retries.
- PR reviewers can read CI logs and artifacts through Agent Hub. CI sends lint and test results directly and leaves log collection to the shared reviewer tools.

## 2026-12-20

### Fixed

- Browser Back now closes the navigation drawer, Settings, profile and notifications so you can use the previous page.
- Pulling down slowly from a button at the top of a refreshable page now refreshes the page in mobile Chrome.

## 2026-12-19

### Fixed

- Marking a notification read or unread in Django admin now updates its read time just as the API does.

## 2026-12-16

### Added

- AppSnackbar accepts an optional action button, such as Undo.

### Changed

- The selection slides between General, Bug and Feature in Send feedback. With reduced motion enabled, it changes immediately.
- The feedback confirmation now uses the app’s colors and keeps View issue within reach on narrow screens.
- Obi-Wan receives the vulnerability and malware results when reviewing Dependabot lockfile updates.
- On phones, Connected Apps shows Revoke below the client ID so long app names have the full row.
- Settings and Send feedback use the same header spacing and icon treatment.
- Sign-in, registration and password recovery forms sit in the center of the screen when space allows.
- Choose General, Bug or Feature directly in Send feedback.

### Fixed

- Long confirmation messages wrap on narrow screens, and a previous page message no longer covers pairing confirmations.

### Removed

- The frontend lint tools now resolve `minimatch` 11.0.10 without a temporary npm override.

## 2026-12-15

### Added

- **Pair feeder** generates a feeder token. Save it to return to the dashboard, where **Test LED** checks the Nano without dispensing a snack.
- Pair an Arduino Nano ESP32 and [test its LED](firmware/README.md) from Django over HTTPS without dispensing food or recording a snack.

### Changed

- The header, browser tab and home screen now share the Flame fruit logo.
- Unread notifications now highlight the entire row, including the action button. Dividers separate errors and individual notifications, and a spinner shows which action is pending. Loading and error panels have even spacing above and below.
- Brief confirmations now appear after feeder changes, token saves and replacements, confirmed snack requests, app disconnections and clearing all notifications. Posting feedback closes the form and offers **View issue** for 12 seconds.
- The Galley now uses consistent page headings, buttons and dialogs. Pairing failures keep the token available for retry, and disabled snack controls are visibly muted while the Nano is busy.

- Feeder setup shows progress and errors below the name or deletion prompt. Retry a failed save, rename or deletion in place. The trash icon next to the Nano opens a confirmation before deletion.
- Pairing shows a brief notification with vertically centered text and icons when you copy the feeder ID or token. If automatic copying fails, the notification tells you to copy it manually.
- Connected apps shows the same progress panel while checking availability, loading permissions and fetching an action for review.
- Loading and error panels now offer a retry where the request failed. Pairing keeps your token in place and notification updates keep the inbox visible.
- The dashboard and account forms now sit on a raised cream panel. **Manage pairing** shows the token replacement warning alongside the Nano’s name.
- If you have no feeder, choose **Set up your feeder** on the dashboard to open the naming form.
- The [Nano ESP32 sketch](firmware/README.md) includes the Sabo's Galley address and public HTTPS certificates. Setup now requires only Wi-Fi credentials, a feeder ID and a feeder token. Before rebuilding an existing sketch, rename `FEEDER_PASSWORD` to `FEEDER_TOKEN` in `secrets.h` and keep its value.
- The Nano connection panel shows LED and snack request timeouts. You can test the LED without resending a snack request. **Last confirmed request** updates only when the Nano acknowledges a snack request.
- Each account can have one feeder. Boards using the original `DEVICE_TOKEN` need [a feeder ID, a new token and a fresh upload](firmware/README.md#-pair-the-board).
- Uvicorn now serves Django with MCP on or off, so the Arduino can long poll without enabling the connector.
- The [README](README.md) now shows how to set up feeders and record a simulated snack in Sabo’s Galley. The [architecture guide](docs/ARCHITECTURE.md#mcp) clarifies which MCP changes start in FullStackTemplate.

### Removed

- The sign-in pages and dashboard now show “Sabo’s Galley” without the dog feeder subtitle. The login screen also drops the repeated “Login” heading.
- Feeder setup no longer asks for a local URL. The Nano connects to Django over HTTPS.

## 2026-12-14

### Added

- Each GitHub workflow has a matching test directly in [`.github/tests/`](.github/tests/). The [test command](docs/ARCHITECTURE.md#repository-root-and-github) runs them alongside Infrastructure’s shared CI checks.

### Changed

- Use [agent switches](docs/SETUP.md#agent-switches) for PR review publishing and triage. Public posting now uses `DJANGO_PUBLIC_FEEDBACK_ENABLED` in GitHub Actions and Django.
- [Contributor guidance](AGENTS.md#simplify-the-change) now calls for updating callers together and letting outdated callers fail clearly.
- The [workflow guide](docs/WORKFLOWS.md#new-github-issues) explains when Clerk Kent runs and how to finish triage on an existing issue.

## 2026-12-12

### Fixed

- Corrected the release and ticket guides to identify `env-prod` as the production branch and keep application tickets open until deployment is verified.

### Changed

- Each app or MCP feedback submission opens a GitHub issue and returns its link. Agent Hub handles triage. If a post times out, check GitHub before submitting again. [Release settings](docs/FEEDBACK.md#production-release)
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
