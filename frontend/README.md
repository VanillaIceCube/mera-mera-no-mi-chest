# 🖥️ Mera Mera no Mi Chest frontend

Sabo’s Galley uses React, Vite and Material UI. Signed-in users can pair their feeder, test its LED and send snack requests.

## 🧭 Structure

Start with the entry points below. The architecture guide covers folder ownership, module names, and which source files need a sibling test. [Frontend file placement](../docs/ARCHITECTURE.md#frontend)

| To change | Start here |
| --- | --- |
| Routes and layout | [App](src/App.jsx) |
| Account settings | [Shared dialog](src/components/app-core/SettingsDialog.jsx), [account preferences](src/components/app/AppSettings.jsx) |
| Header and notifications | [AppHeader](src/components/app-core/AppHeader.jsx), [NotificationsMenu](src/components/app-core/NotificationsMenu.jsx) |
| Sign-in, registration, and password reset | [AuthForm](src/components/app-core/AuthForm.jsx) and [route pages](src/pages/authentication/) |
| Shared colors, typography, and component styles | [Theme](src/theme.js) |
| Feeder setup, renaming and deletion | [EditFeeder](src/components/app/EditFeeder.jsx) |
| Loading and error panels | [RequestStatus](src/components/app/RequestStatus.jsx) |
| Feeder dashboard, LED tests and snack requests | [HomePage](src/pages/home/HomePage.jsx) |
| Feeder token setup and replacement | [PairFeeder](src/components/app/PairFeeder.jsx) |
| Loading and saving feeders | [Feeder list hook](src/hooks/feeders/useFeederList.js) and [API client](src/services/feeders/feederClient.js) |

## 💻 Local development

Use [AuthField](src/components/app-core/AuthForm.jsx) for sign-in, registration and password recovery. Feedback uses three buttons with a single selected type. Render the `snackbar` from `useSnackbarState()` inside dialogs that stay open so the Close button remains reachable by keyboard.

Pass a button to the `action` prop of `AppSnackbar` to replace the default close button. With `duration={null}`, the message stays open until the caller dismisses it. Clicking the action does not call `onClose`. For Undo, restore the item and clear the removal state so the snackbar disappears.

The signed-in drawer includes an explicitly public GitHub feedback form when enabled. See the [configuration and staff review guide](../docs/FEEDBACK.md).

Use Node.js 24.15+ within 24.x or Node.js 26.x, matching `package.json`.
From the repository root:

```powershell
Set-Location frontend
npm ci
npm start
```

Vite listens on local port 3000. The Docker profile also sets the application hostname and API origin. [Local Docker setup](../deploy/README.md#-local-development)

## ⚙️ Configuration

`VITE_API_BASE_URL` sets the API origin. An unset value in native development uses `http://localhost:8000`. An explicitly empty value uses the page’s origin. Development Compose sets it at runtime. Production Docker builds compile an empty value into `dist/`. Treat all Vite variables as public.

The browser checks Django’s public OAuth resource metadata to discover MCP. Set `DJANGO_MCP_ENABLED=1` on the backend and restart it to enable live connections and consent routes.

Vite’s `base` sets the router and asset prefix independently of the API origin. Production serves the app at the domain root. Nginx serves deep links through the SPA fallback. [Frontend Nginx routes](docker/nginx.conf)

## 🗺️ Routes and behavior

Route pages load through `React.lazy` and the shared `RouteContent` boundary.
The application shell stays usable while a page loads. Authentication guards
run before protected lazy pages render, and a failed import offers a full-page
reload at the current URL, preserving its query and deployment base. Navigating
to another route clears that route's error state. The build emits separate page
chunks; shared vendor code remains part of the signed-out dependency graph.

Public routes are `/login`, `/register`, `/forgot-password`, and
`/reset-password?uid=...&token=...`. The feeder dashboard at `/` requires sign-in.
Unknown routes redirect there.

Authentication-page destinations use React Router links with real `href` values,
keyboard activation and native new-tab behavior. Connected apps is discoverable
in the profile menu when the connector is enabled.

## 🔐 Sessions and connections

FullStackTemplate owns the shared session store. It keeps access and refresh tokens and trimmed profile fields in `sessionStorage`. Use `getSessionSnapshot` when sending requests, `useSession` when rendering and the store’s methods when writing. Login and logout change the account generation. Token rotation keeps it. [Session store](src/services/authentication/sessionState.js) · [Session hooks](src/hooks/authentication/useSession.js)

When the account changes, reset private drafts, menus and navigation. Use `useSessionGuard` before a pending operation navigates or updates shared UI. Auth forms also guard the current URL and disable repeat submissions. Queue logout or expiry messages in `pendingSnackbar` before clearing the session so the login page can display them.

Protected requests add the stored JWT when the caller omits authorization. Public auth forms send no injected token. Preserve caller headers (objects, tuple arrays or `Headers`) across one refresh and retry. Invalid refresh credentials or a second protected 401 clear the session. Temporary failures allow retry. Discard refresh results from a previous login and preserve a validated connection path and query through sign-in. [Request client](src/services/http/requestClient.js)

`useNotifications` owns unread state, retries and item or bulk action locks. Ignore stale responses after unmount, an account switch or a newer mutation. Token rotation preserves pending work. Keep failed actions retryable and navigate only after a valid mark-read response. [Notification hook](src/hooks/notifications/useNotifications.js)

At `/connections/authorize?approval_id=<opaque UUID>`, load the preview with the app JWT, render untrusted content as text and submit the signed ticket only after an explicit decision. A stale ticket requires a fresh preview. Serve this page in a top-level window with `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `no-store` and `no-referrer`. Mera has no action approval handler yet. With MCP disabled, connection links return to the dashboard. [MCP consent and approval](../backend/apps/mcp/README.md#browser-consent-and-credentials)

### Connections response contract

Consent, decision, listing and revocation require a JSON object on success. For an empty, malformed, scalar or array response, show `Request failed.` and stay on the page. For HTTP failures, use the first nonblank string in `error_description`, `detail` or `error`, falling back to `HTTP <status>`. Send the app JWT, omit cookies, preserve form encoding and follow only validated callbacks. [Connections client](src/services/connections/connectionsClient.js)

## 🎨 Style guide

Put shared styling and document defaults in the Material UI theme and `MuiCssBaseline`. For component-specific CSS, import a sibling `Name.module.css` with the component’s basename. Use Material UI props for small spacing adjustments. [Notification menu styles](src/components/app-core/NotificationsMenu.module.css)

Use the shared theme for page and surface colors, Material UI controls and keyboard focus. Keep sibling JSX sections in visual order so keyboard navigation follows the screen. [Theme](src/theme.js)

### Foundations

- Set the cream surfaces, navy text, red actions and focus styles in `src/theme.js`. Component styles use the theme’s CSS variables.
- Replace `public/mera-mera-no-mi-chest-mark.svg` for the wordmark icon and browser install surfaces. Update the connector copy in `backend/apps/mcp/chatgpt/assets/logo.svg`, the browser title and theme color in `index.html`, and install metadata in `public/manifest.json`.
- [GalleyPage](src/components/app/GalleyPage.jsx) provides the paper and heading for the dashboard, account forms and connected apps. The dashboard and account forms use the Sabo’s Galley wordmark. Keep one main heading per page.
- Use the raised button for the main entry action, contained buttons for primary tasks and outlined buttons for secondary actions. [FeederDialog](src/components/app/FeederDialog.jsx) shares the Nano row and form actions between setup and pairing. Use [RequestStatus](src/components/app/RequestStatus.jsx) for progress and failures.
- Use [useSnackbar](src/components/app-core/AppSnackbar.jsx) for brief confirmations. Wait for a successful response, including the Nano receipt for snack requests. The pairing dialog uses the same snackbar state inside its focus boundary for clipboard notices. Keep warnings, retry actions and LED status visible inline.

### Authentication

- Build public authentication pages with `AuthForm`. It centers the form vertically and lets the page scroll when the form is taller than the viewport.
- Give every form a visible heading, native submit behavior, and browser
  autocomplete metadata.
- Show API outcomes through the shared application snackbar.
- Avoid exposing whether an email address belongs to an account in
  forgot-password responses.

### Application shell

- Home manages one feeder. Pairing and [device commands](../backend/README.md#feeder-led-test) use HTTPS. Only the first matching Nano receipt updates the time of a snack request. The drawer provides Home, Settings and Send feedback when enabled.
- The header contains notifications and the profile menu. The profile menu includes **Sign out** and, when MCP is enabled, **Connected apps**.
- Add future product routes behind `AuthenticatedRoute` unless they are
  intentionally public.

<a id="checks"></a>

## 🧪 Checks

Use the real router and Material UI controls in tests. Cover sign-in, account changes, redirect safety and failed lazy imports at the shell. The startup test boots the real React root, checks the signed-out form and exercises theme and focus behavior. [Startup test](src/index.test.jsx) · [Test placement](../docs/ARCHITECTURE.md#frontend)

Use [usePageGestures](src/hooks/gestures/usePageGestures.js) on the current page surface. Pass the navigation action and the gesture ref from [GestureDrawer](src/components/app-core/GestureDrawer.jsx) to show the drawer during a swipe. Refreshable pages provide an async data reload and render [PullToRefreshIndicator](src/components/app-core/PullToRefreshIndicator.jsx) before their content. Keep existing data visible and report refresh failures through the page's usual error UI. A deliberate gesture can start on ordinary buttons, including their icons. Taps still activate those controls. Checkbox labels can opt in with `data-page-gesture-start`. Disable gestures while edits or dialogs are active. Use the `data-page-gestures-ignore` attribute on controls or regions that own their touch interactions. Notoli and MacroMapper keep matching copies of the shared gesture code.

Run these from `frontend/`. The production build also runs strict lint. Use `npm run lint:fix` to apply available fixes.

```powershell
npm test
npm run lint:strict
npm run format:check
npm run build
```

To check Connected Apps and the feedback dialog in touch-enabled Chromium, install it once with
`npx playwright install chromium` and run `npm run test:browser`.

## 🛠️ Maintenance

Use `package.json` for supported dependency ranges and `package-lock.json` for installed versions. Keep shared React dependencies aligned across FullStackTemplate and its applications and product-specific packages in their owning app. [Package manifest](package.json) · [Lockfile](package-lock.json)

<a id="minimatch-override"></a>

The frontend temporarily overrides `minimatch@>=9 <11.0.1` to `^11.0.1` for
[GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249).
ESLint, its config-array, the JSX accessibility plugin and typescript-estree
still request older majors; upgrading ESLint alone does not remove the advisory.
These are build/lint dependencies, not
browser globbing APIs. Keep the version selector scoped to the affected modern
API family; do not apply it to legacy callable minimatch 3 consumers.

Minimatch 11 removes `makeRe`, `AST` and internal matcher methods. The current
parents use the retained matching API. Validate a clean `npm ci`, `npm ls
minimatch glob --all`, strict lint, tests and the production build whenever a
parent or override changes. Review upstream API changes before widening the
selector. Remove overrides once all parent ranges natively accept patched
versions, regenerate the lockfile and repeat those checks.

Keep Material UI and icons on compatible versions and regenerate the lockfile
together. Prefer `sx` and `slotProps`; preserve accessible control labels. Vitest loads sibling `.module.css` files in jsdom. Assert computed styles in the component suite and verify responsive geometry in a browser. Follow the Node range in `package.json`,
and verify clean installs, strict lint, formatting, tests and production builds.
See [Docker dependency maintenance](../deploy/README.md#development-dependency-reproducibility).

<a id="-related-guides"></a>

## 📚 Reference

- [Backend APIs](../backend/README.md).
- [MCP permissions and client setup](../backend/apps/mcp/README.md).
- [Local Docker and production releases](../deploy/README.md).
