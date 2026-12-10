# 🏗️ Mera Mera no Mi Chest architecture

<a id="mera-mera-no-mi-chest-architecture"></a>

Mera Mera no Mi Chest uses the React/Django foundation and Python MCP framework from FullStackTemplate alongside Notoli and MacroMapper. This repository owns the application's behavior and integrations. Each app owns its product data, accounts, OAuth issuer, grants and tools.

<a id="repository-root-and-github"></a>

## 📁 Repository root and GitHub

| Location | What belongs here |
| --- | --- |
| Repository root | `README.md` introduces the project, `AGENTS.md` defines contributor agreements and `CHANGELOG.md` records changes for readers. Keep the license in `LICENSE.md` and Git rules in `.gitignore` and `.gitattributes`. Keep local databases, `.env` files, dependency installs, build output and caches out of source control. |
| `.github/` | Put Dependabot ecosystem and directory configuration in `dependabot.yml`. |
| `.github/workflows/` | Add or update GitHub Actions YAML for triggers, permissions and calls to reusable workflows. `ci-orchestrator.yml` wires PR checks, `ci-auto-merge.yml` calls the Dependabot policy, and `alert-*.yml` routes security feeds. Document changes to checks in [WORKFLOWS.md](WORKFLOWS.md). Infrastructure generates `ci-deploy.yml`. This application owns the triggers in `ci-record-deployment.yml`, which calls Infrastructure's reusable deployment reporter. |
| [docs/](./) | Keep repository-wide guides here. This guide covers file placement. [SETUP.md](SETUP.md) covers configuration and [TICKETS.md](TICKETS.md) covers issue tracking. Put pipeline diagrams in [WORKFLOWS.md](WORKFLOWS.md) and automation upkeep in [MAINTENANCE.md](MAINTENANCE.md). |

Use JavaScript for executable GitHub automation helpers. A shared CI gate or scanner belongs in Infrastructure. Reviewer and alert-triage logic belongs in AgentHub. Both repositories place reusable helpers in `.github/scripts/` and keep each action's JavaScript beside its `action.yml`.

The template currently tracks workflow YAML and Dependabot configuration under `.github/`. For a helper unique to this repository, add `.github/scripts/<name>.js` and wire its `.test.js` into CI. Keep workflow and action metadata in YAML, fixtures and configuration in their data formats, and instructions in Markdown. Workflow steps may invoke tools from their owning directories, as the generated deployment workflow does with Python in `deploy/production/`. [GitHub setup](SETUP.md) · [Workflow guide](WORKFLOWS.md)

<a id="frontend"></a>

## 🖥️ Frontend

A login starts in `frontend/src/pages/authentication/Login.jsx`. The auth client posts to `/auth/login/`, Django validates the credentials and returns the JWT pair, and `sessionState.js` publishes the signed-in browser session. The HTTP client supplies its access token on protected requests. For example, Django filters notification results to the signed-in recipient. [Login page](../frontend/src/pages/authentication/Login.jsx) · [Auth client](../frontend/src/services/authentication/authApiClient.js) · [Notification view](../backend/apps/notifications/views.py)

| Location under `frontend/` | Where to put a change |
| --- | --- |
| `frontend/` root | `index.html` is the Vite entry document. Keep dependency declarations and scripts in `package.json` with `package-lock.json`, build and Vitest settings in `vite.config.mjs`, ESLint rules in `eslint.config.mjs`, and formatting in `.prettierrc.json` and `.prettierignore`. Browser build inputs are public. |
| `docker/` | Frontend production and hot-swap Dockerfiles, each with its matching `.dockerignore`, use `frontend/` as the build context. `nginx.conf` serves the built UI, handles browser routes and proxies backend paths for this image. |
| `public/` | Put assets served by URL here, such as the web manifest and browser icon referenced by `index.html`. Connector listing artwork has a separate home under `backend/apps/mcp/chatgpt/assets/`. |
| `src/` | `index.jsx` mounts React, `App.jsx` composes routes, providers and the shell, and `theme.js` defines Material UI styles and document defaults through `CssBaseline`. Put page-specific layout with the page or component. |
| `src/components/app-core/` | Shared shell and controls, including the header, drawer, auth form, route guard, route content, navigation bridge, notification menu, [date picker](../frontend/src/components/app-core/Calendar.jsx), and [Settings dialog](../frontend/src/components/app-core/SettingsDialog.jsx). Keep route-level composition in `src/pages/`. |
| `src/components/app/` | Product UI, including feeder management in the drawer and [AppSettings](../frontend/src/components/app/AppSettings.jsx) for account preferences. |
| `src/pages/authentication/` | Route-level login, registration, forgotten-password and reset screens. Register new route paths in `App.jsx`. |
| `src/pages/connections/` | Connected Apps and OAuth consent screens. The optional action review uses the same Connections page. |
| `src/pages/home/` | The signed-in dashboard owns feeder selection and snack status. |
| `src/hooks/authentication/` | Reactive session access and guards for work that may finish after the account or route changes. |
| `src/hooks/feeders/` | The home page and drawer each load a fresh list on mount through `useFeederList`. The hook handles cancellation and retry. |
| `src/hooks/gestures/` | Shared touch recognition for the navigation drawer and page refresh. The drawer and refresh indicator render feedback in `src/components/app-core/`. |
| `src/hooks/notifications/` | Notification loading and state. Put its HTTP calls under `src/services/notifications/`. |
| `src/services/authentication/` | Auth requests, post-login return paths for connected apps, and browser session storage. |
| `src/services/connections/` | Consent, approval and connection-management requests. |
| `src/services/feeders/` | Feeder and snack requests through the authenticated HTTP client. |
| `src/services/http/` | Authenticated transport, token refresh, response parsing and API errors. |
| `src/services/navigation/` | Imperative navigation from outside React through the router or native browser. |
| `src/services/notifications/` | Calls to the notification endpoints. |
| `src/services/settings/` | Authenticated account settings requests for the drawer dialog. |
| `src/test-helpers/` | Put utilities shared by suites here. `utils.jsx` renders with routing and the theme. Keep feature assertions with the feature. |

In `frontend/src/`, organize `components/`, `pages/`, `hooks/` and `services/` one folder deep by purpose. Keep related modules and their tests together. Use lowercase folder names with hyphens between words. Use PascalCase `.jsx` for components and pages, `useName.js` for hooks, and `.js` for plain client or state logic. [Frontend guide](../frontend/README.md)

Give every application `.js` or `.jsx` module under `frontend/src/` a sibling `Name.test.js` or `Name.test.jsx`, including entry points and domain modules. The startup and component suites cover `src/theme.js`. Exercise `src/test-helpers/` through its callers. Neither needs a dedicated test. Test stylesheet behavior through the component that imports it. [Startup test](../frontend/src/index.test.jsx)

Put shared styling and document defaults in the Material UI theme and `MuiCssBaseline`. For component-specific CSS, import a sibling `Name.module.css` with the component’s basename. Use Material UI props for small spacing adjustments.

<a id="backend"></a>

## 🐍 Backend

The feedback app publishes explicit public submissions through the configured GitHub App installation. Django records the publication claim and queues its recovery task in one transaction when triage is enabled. The worker resumes from the issue’s saved classification after a partial failure. The shared Infrastructure workflow verifies Backlog on the JudeVerse project using its existing project credential. The historical private endpoint and its staff-reviewed handoff remain separate. [Setup and review procedure](FEEDBACK.md)

Start at [`triage.run`](../backend/apps/feedback/triage.py) to follow a published report. [`classification.py`](../backend/apps/feedback/classification.py) searches public issues and saves the model’s selections by repository and issue number. [`parents.py`](../backend/apps/feedback/parents.py) checks recent issues for an existing parent or a previous submission before creating a parent. [`links.py`](../backend/apps/feedback/links.py) verifies parent, peer and dependency links. [`branches.py`](../backend/apps/feedback/branches.py) checks published branches and records verified URLs.

| Location under `backend/` | Where to put a change |
| --- | --- |
| `backend/` root | `manage.py` is the Django command entry point. Declare Python dependencies in `pyproject.toml`, update `uv.lock` alongside them and keep Ruff policy in `ruff.toml`. |
| `config/` and `config/tests/` | Put project-wide settings, environment handling, app registration and email configuration in `settings.py`. `urls.py` mounts app routes. `asgi.py` wires Django and the optional MCP transport, and `wsgi.py` exposes the WSGI application. Add settings and email-delivery regressions under `config/tests/`. |
| `docker/` | Put backend production and hot-swap Dockerfiles and their adjacent, Dockerfile-specific ignore files here. Both use `backend/` as their build context. |
| `apps/` | Register Django apps in `config/settings.py`. For REST apps, mount the app’s `urls.py` in `config/urls.py`, put HTTP handling in `views.py` and request validation in `serializers.py`. Keep persisted models in `models.py`, schema history in `migrations/` and multi-module behavior suites under `tests/`. |
| `apps/authentication/` | Custom user model, admin registration, account serializers, registration, login and password recovery. Put schema changes in `migrations/` and behavior tests under `tests/`, grouped by flow. |
| `apps/notifications/` | Notification model, admin registration, serialization and recipient-scoped API. Put endpoint behavior in `views.py`, routes in `urls.py`, model migrations in `migrations/` and regression cases in `tests/`. |
| `apps/feeders/` | Account-owned feeders and their last snack times. The viewset scopes queries to the signed-in owner. The serializer validates addresses and limits edits to submitted fields. |
| `apps/settings/` | Per-account settings model and validation shared by the authenticated REST endpoint and scoped MCP tools. |
| `apps/feedback/` | `services.py` saves private feedback and handles public submissions from REST and MCP. `publishing.py` publishes and recovers GitHub issues. `tasks.py` queues and retries work. `triage.py` applies a saved or new classification to the report and its related issues. Put behavior tests in `tests/`. |
| `apps/mcp/` | The MCP guide and packages for the shared implementation, starter tool registry and connector materials. Use the locations below for each. |

### MCP

| Location under `backend/apps/mcp/` | Where to put a change |
| --- | --- |
| `framework/` and `framework/tests/` | Canonical implementation. Put OAuth and consent in `oauth.py`, `views.py` and `urls.py`, transport and lifecycle in `server.py`, `routing.py` and `asgi.py`, and settings, proxy checks and error handling in their named modules. Add profile, OAuth or transport regressions in the corresponding test suite. Changes to this shared contract start here and are adopted in each consuming app. |
| `tools/` | `server.py` registers the connection, account settings and feedback tools. `feedback.py` calls the feedback service for board discovery and public posting. Put wire models in `schemas.py` and connector regressions under `tests/`. A derived app can extend the registry and configure its own sensitive-action approval handler. The template leaves the handler unconfigured and MCP disabled by default. |
| `chatgpt/` and `chatgpt/assets/` | `mcp.json` describes the example endpoint and OAuth client, `plugin.json` describes the listing, and `assets/` holds its referenced logo. Its local `.gitignore` excludes ZIP archives and account-specific `.app.json` files. |

For example, a change to shared OAuth discovery belongs in the framework and its tests. A tool that reads a user's board belongs in Notoli. [Backend guide](../backend/README.md) · [MCP guide](../backend/apps/mcp/README.md)

<a id="deployment"></a>

## 🚀 Deployment

| Location | Where to put a change |
| --- | --- |
| `deploy/` | Local stacks and their inputs. `compose.hotswap.yml` mounts editable source, `compose.yml` runs built images behind local HTTPS, and `nginx.conf` routes between services. Commit local defaults to `.env.example` and keep machine-specific values in ignored `.env`. Keep local and production instructions together in `deploy/README.md`. |
| `deploy/production/` | Example release policy lives in `app.json`, including environment names and readiness probes. `compose.yml` describes the app services. The example domain and networks are onboarding inputs. Production activation belongs to an adopter with a configured target. |
| [deploy/production/workers/](../deploy/production/workers/) | Infrastructure supplies the host worker modules included in each release bundle. `feedback_worker.py` prepares the Django worker, stops it before the SQLite backup and starts it after web readiness checks pass. The worker runs `triage_feedback` in `backend/apps/feedback/tasks.py`. |
| `deploy/tests/unit/` | Isolated release guards, such as readiness retry behavior and failure messages. The tracked tests are synchronized from Infrastructure's `deploy/tests/unit/`. |
| `deploy/tests/integration/` | Release bundle contracts, host preflight, startup and disposable Docker/SQLite checks. The tracked tests are synchronized from Infrastructure's `deploy/tests/integration/`. |

For an app-specific readiness probe, change `deploy/production/app.json`. To change how releases evaluate a probe, edit Infrastructure's `deploy/release.py` and its tests first. Synchronize the launcher, workers, builder, tests and rendered `.github/workflows/ci-deploy.yml` with Infrastructure's `main`. The production guide documents the parity check. [Deployment guide](../deploy/README.md)
