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

This application uses the [FullStackTemplate GitHub baseline](https://github.com/VanillaIceCube/fullstack-template/blob/main/docs/SETUP.md#-github-settings). AgentHub supplies Obi-Wan for code review, Lint Eastwood for build review, RoboCop for security review and Clerk Kent for bookkeeping. The four reviewers use separate restricted Responses API keys in the Mera Mera no Mi Chest OpenAI project. In the OpenAI project's **Limits** settings, **Enforce a hard limit** is enabled at $10 per month. New requests begin failing with HTTP 429 when enforcement takes effect. When rotating a reviewer credential, update both the Actions and Dependabot secrets. [Reviewer identities and credential names](https://github.com/VanillaIceCube/fullstack-template/blob/main/docs/SETUP.md#reviewer-identities)

Store the separate [triage keys](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/SETUP.md#ai-reviews) in Actions only.

### Agent switches

Set `AGENT_HUB_PR_REVIEW_ENABLED=true` to run and publish all four PR reviews.

Configure Clerk Kent and RoboCop and retire any previous Django feedback worker before setting `AGENT_HUB_TRIAGE_ENABLED=true`. Issue classification and security alert triage share `AGENT_HUB_TRIAGE_MODEL` (default `gpt-6-luna`) and `AGENT_HUB_TRIAGE_REASONING_EFFORT` (default `medium`). [Review and triage settings](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/SETUP.md#agent-switches)

### Issue intake

Store `JUDEVERSE_PROJECT_TOKEN`, `CLERK_KENT_PRIVATE_KEY` and `CLERK_KENT_OPENAI_API_KEY` as repository Actions secrets. Create a dedicated Clerk Kent key in this repository’s reviewer project. Set `CLERK_KENT_APP_ID` and `OPENAI_REVIEWERS_PROJECT_ID` as Actions variables. [Board setup](https://github.com/VanillaIceCube/infrastructure/blob/main/docs/SETUP.md#judeverse-project-intake) · [Clerk Kent setup](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/SETUP.md#github-issue-intake)

The web app and MCP feedback tool link to the repository's [Feedback Board](https://github.com/VanillaIceCube/mera-mera-no-mi-chest/issues/views/MDQ6VmlldzM5Mjk4). The [production release guide](../deploy/README.md#-production-releases) covers `sabo.judeandrewalaba.com`.
