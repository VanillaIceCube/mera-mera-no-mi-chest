# 🧰 Mera Mera no Mi Chest setup

<a id="mera-mera-no-mi-chest-setup"></a>

## 💻 Local development

Start the Docker development profile and open `http://mera-mera-no-mi-chest.localhost:3000`. The backend listens on port 8000. For a native checkout, follow the backend guide to install the locked Python environment and migrate the database, then start the frontend. [Local Docker](../deploy/README.md#-local-development) · [Backend](../backend/README.md) · [Frontend](../frontend/README.md)

## 🧪 Verify locally

Sign in with a local test account and open the notifications menu. A successful list request checks both the frontend and the authenticated API. [Frontend checks](../frontend/README.md#-checks) · [Backend checks](../backend/README.md#-checks)

### Playwright MCP

Set up Playwright MCP once on the machine that runs Codex. You need Node.js 20 or later, npm, and a supported browser. Codex launches the server with an isolated browser profile. [Playwright MCP setup](https://github.com/microsoft/playwright-mcp#codex)

On Windows, run this in PowerShell with the Codex desktop CLI available. It uses the active Node installation and keeps generated browser artifacts in the temporary directory.

```powershell
$node = (Get-Command node.exe -CommandType Application).Source
$npx = Join-Path (Split-Path -Parent $node) 'node_modules/npm/bin/npx-cli.js'
$outputDir = Join-Path $env:TEMP 'codex-playwright-mcp'
codex.exe mcp add playwright -- $node $npx -y '@playwright/mcp@0.0.86' --isolated --output-dir $outputDir
```

On macOS or Linux, use the `codex` and `npx` commands on your `PATH`.

```sh
codex mcp add playwright -- npx -y '@playwright/mcp@0.0.86' --isolated --output-dir "${TMPDIR:-/tmp}/codex-playwright-mcp"
```

Restart Codex and type `/mcp` to confirm `playwright` is connected. Start the target app using its local development guide. Give Codex the URL, the steps to perform, and the expected result. Use a local test account and disposable data for signed-in checks. [Codex MCP setup](https://learn.chatgpt.com/docs/extend/mcp?surface=app#connect-codex-to-an-mcp-server)

> Use Playwright MCP to open `http://mera-mera-no-mi-chest.localhost:3000/login`. Verify that the sign-in form renders and report what you observe.


## Repository configuration

This application uses the [FullStackTemplate GitHub baseline](https://github.com/VanillaIceCube/fullstack-template/blob/main/docs/SETUP.md#-github-settings). AgentHub supplies Obi-Wan for code review, Lint Eastwood for build review and RoboCop for security review. Verify the existing $10 monthly project limit and the approved gateway caps before enabling reviews. Store the three App private keys and their scoped review gateway keys in both Actions and Dependabot. Use the [template’s reviewer identities](https://github.com/VanillaIceCube/fullstack-template/blob/main/docs/SETUP.md#reviewer-identities). Keep upstream model keys on the metering gateway.

### Agent switches

Follow the [application settings](https://github.com/VanillaIceCube/fullstack-template/blob/main/docs/SETUP.md#agent-switches) for this repository’s `REVIEW_GATEWAY_HOST`, [job-specific OIDC policy](https://github.com/VanillaIceCube/infrastructure/blob/main/docs/MAINTENANCE.md#agent-workflow-checks) and separate review, publishing and triage switches. Set `GH_AW_OTEL_METRICS=false` before enabling reviews or triage. Keep `ROBOCOP_TRIAGE_KEY` in Actions only. Disabling reviews blocks same-repository PRs. Board intake continues when triage is off.

### Issue intake

Store `JUDEVERSE_PROJECT_TOKEN`, `CLERK_KENT_PRIVATE_KEY` and the dedicated gateway key `CLERK_KENT_TRIAGE_KEY` as Actions secrets. Set `CLERK_KENT_APP_ID` as an Actions variable. [Board setup](https://github.com/VanillaIceCube/infrastructure/blob/main/docs/SETUP.md#judeverse-project-intake) · [Clerk Kent setup](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/SETUP.md#github-issue-intake)

The web app and MCP feedback tool link to the repository's [Feedback Board](https://github.com/VanillaIceCube/mera-mera-no-mi-chest/issues/views/MDQ6VmlldzM5Mjk4). The [production release guide](../deploy/README.md#-production-releases) covers `sabo.judeandrewalaba.com`.
