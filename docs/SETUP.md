# 🧰 FullStackTemplate setup

<a id="fullstacktemplate-setup"></a>

## 💻 Local development

Start the Docker development profile and open `http://fullstacktemplate.localhost:3000`. The backend listens on port 8000. For a native checkout, follow the backend guide to install the locked Python environment and migrate the database, then start the frontend. [Local Docker](../deploy/README.md#-local-development) · [Backend](../backend/README.md) · [Frontend](../frontend/README.md)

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

> Use Playwright MCP to open `http://fullstacktemplate.localhost:3000/login`. Verify that the sign-in form renders and report what you observe.

---

## 🚀 Set up a new application from FullStackTemplate

Follow this walkthrough when creating a repository from the template or restoring its GitHub configuration. For an existing JudeVerse app, use its own guide for its domains, credentials and release checks. [Notoli setup](https://github.com/VanillaIceCube/notoli/blob/main/docs/SETUP.md) · [MacroMapper setup](https://github.com/VanillaIceCube/macromapper/blob/main/docs/SETUP.md)

### Give the application its own identity

Set the new app's local hostname and environment names in its Docker configuration. Check the frontend API origin, Django hosts and CSRF origins together. For an app that exposes MCP, configure its public issuer, resource URL and client registration for that app. Keep example environment files safe to commit and put real values in the local ignored environment files. Start the app and exercise a browser-to-backend request before configuring GitHub. [Docker configuration](../deploy/README.md#-configuration-and-routing) · [Backend settings](../backend/README.md) · [MCP guide](../backend/apps/mcp/README.md)

<a id="-github-settings"></a>

### GitHub settings

Configure these settings on the new repository's default branch before activating required checks. The values below were checked against FullStackTemplate on November 28, 2026.

#### General and access

| Under **Settings** | FullStackTemplate configuration |
| --- | --- |
| General → Repository | Public, default branch `main`. Issues, pull requests, Wiki and Discussions are enabled. Projects is enabled as a repository feature, but JudeVerse tracks work in native Issues. Downloads and Pages are off. |
| General → Template repository | The source repo's GitHub **Template repository** switch is off. To offer GitHub's **Use this template** button, the source owner must enable it. An adopting application can remain an ordinary repo. |
| General → Pull requests | Allow merge commits, squash merges and rebase merges. Merge commits use the standard merge title and PR title as the body. Squash merges use the commit or PR title and commit messages as the body. Leave automatic head-branch deletion, update-branch suggestions and web commit signoff off. |
| General → Auto-merge | Enabled in the template. For a new app, turn this on after the default-branch policy emits its required check. [Branch protection](#-branch-protection) |
| Access and integrations | The current template has one collaborator with admin access, zero repository webhooks, SSH deploy keys, custom autolinks or self-hosted runners. Configure the reviewer GitHub App installations separately. The production SSH credential authenticates to the app host. |
| Releases | Release immutability is off. The application release workflow records container image digests and deploys through the protected production branch. [Production release guide](../deploy/README.md#-production-releases) |

#### Actions

In **Settings → Actions → General**, enable Actions, allow all actions and reusable workflows, and require actions to be pinned to full-length commit SHAs. The app calls the two JudeVerse reusable-workflow providers at `@main`. The provider resolves its implementation revision for that run. [Local CI workflow](../.github/workflows/ci-orchestrator.yml)

| Control | Value |
| --- | --- |
| Default workflow token | Read repository contents and packages. Each job declares the additional permissions it needs. |
| Allow Actions to create and approve pull requests | Off. The reviewer GitHub Apps publish the three independent reviews. |
| Fork PR approval | Require approval for first-time contributors. Keep secrets on the trusted caller side. |
| Retention and cache | Artifacts and logs retain for 90 days. The Actions cache has a 7-day maximum retention and a 10 GB size limit. |

#### CodeQL and secret scanning

1. In **Settings → Advanced Security**, select **CodeQL analysis → Advanced**. If restoring the template workflows, use the existing callers on `main`. GitHub's default CodeQL setup is unconfigured. Adding a second generated analysis workflow would duplicate the pipeline. [GitHub advanced setup](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/configure-code-scanning/configuring-advanced-setup-for-code-scanning)
2. Check the PR caller and the full-scan caller. Infrastructure owns the `security-and-quality` query suite and the Python, JavaScript/TypeScript and Actions analyzers. Preserve the caller's job-level `security-events: write` for result uploads. [PR checks](../.github/workflows/ci-orchestrator.yml) · [Full-scan caller](../.github/workflows/alert-codeql.yml) · [Shared analyzer](https://github.com/VanillaIceCube/infrastructure/blob/main/.github/workflows/alert-codeql.yml)
3. Under **Actions → CodeQL Alert → Run workflow**, select `main` and enable `scan_only` to validate a full scan independently of ticket reconciliation. Check the default-branch results for `/language:python`, `/language:javascript-typescript` and `/language:actions`. Scheduled runs at midnight Pacific scan and reconcile. A manual run with the checkbox clear reconciles issues.
4. Enable secret scanning, push protection and private vulnerability reporting. The template has non-provider pattern scanning and validity checks disabled. Its PR secret scan is a separate Infrastructure gate. [Security pipeline](WORKFLOWS.md)

#### Dependabot

In **Settings → Advanced Security**, enable the dependency graph, Dependabot alerts and Dependabot security updates. Security updates open remediation PRs for eligible alerts. Version updates use the configuration file on the default branch. The repository-wide **Grouped security updates** control is separate from the two Actions version-update groups below. [GitHub security-update settings](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/configure-security-updates)

| Ecosystem | Directory | Version-update policy |
| --- | --- | --- |
| npm | `/frontend` | Ignore TypeScript `7.0.x` for compatibility with the ESLint parser. |
| uv | `/backend` | Update the locked Python dependencies. Preserve the lowercase `pyyaml` pin used by the updater. |
| GitHub Actions | `/` | Group `VanillaIceCube/infrastructure` references together and `VanillaIceCube/agent-hub` references together. |
| Docker | `/backend/docker` | Ignore Python major and minor updates to preserve the locked Python 3.12 line. Patch and digest updates remain eligible. |
| Docker | `/frontend/docker` | Track the frontend base images. |

All five entries specify `daily` at `00:00` with no timezone override. Dependabot interprets that as weekdays at midnight UTC. The three alert workflows have their own every-day midnight Pacific schedules. Under **Insights → Dependency graph → Dependabot**, check the update jobs for all five ecosystem and directory combinations and inspect the latest logs. A real Dependabot PR also tests its separate secret store. [Version-update configuration](../.github/dependabot.yml) · [GitHub schedule semantics](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#schedule)

#### Native issue tracking

Open the owner's **Settings → Planning** and reuse the existing issue types and native single-select fields. If onboarding under another owner, configure the six types and the Priority, Domain and Size choices listed in the ticket guide. RoboCop uses the Bug type for new security tickets. Set the optional Actions variable `ROBOCOP_PARENT_ISSUE` to a parent issue number in the adopting repo if its alert tickets should be grouped. [Types, statuses and field choices](TICKETS.md)

#### Recreate the Detailed Kanban View

Open the new repository's **Issues** tab. Create a saved repository view, enter the query below, and open **View options** to configure the board. These are the settings from MacroMapper's shared view. [Reference board](https://github.com/VanillaIceCube/macromapper/issues/views/MDQ6VmlldzM0MDcx) · [GitHub repository board controls](https://github.blog/changelog/2026-11-23-issue-statuses-and-repository-boards-are-in-public-preview/)

| Option | Value |
| --- | --- |
| Name and appearance | **Detailed Kanban View**, blue repository icon, empty description |
| Visibility and pin | Shared repository view (team visibility), unpinned |
| Filter and layout | `is:issue state:open`, board layout |
| Columns | Group by **Status**. In order: Backlog, Todo, In progress, In review, Done, Not planned, Duplicate. The open-state filter excludes closed tickets even if their status column is visible. |
| Swimlanes | Group by **Issue type**. |
| Card fields, in order | Assignees, linked pull requests, sub-issue progress, issue type, checks, stacked pull requests, parent issue, updated, closed, author, created, Domain, Priority, Size. Select the native fields by name in the new repo. |
| Sorting | No explicit sort. The option to sort closed items by recency is enabled. |

Save the view, reopen it from **Issues**, and compare a card with the reference board. An open issue's native status determines its column and its issue type determines its swimlane. The new repo gets its own saved-view URL.

### Credentials and integrations

#### Reviewer identities

Give the new application its own reviewer-only OpenAI project. Set the Actions variable `OPENAI_REVIEWERS_PROJECT_ID` to its project ID. Install the three reviewer GitHub Apps for this repository. For a new owner, register private Apps with the following repository permissions. Metadata read is implicit.

| Reviewer | App ID variable | Private-key secret | OpenAI secret and key display name | App permissions |
| --- | --- | --- | --- | --- |
| Obi-Wan | `OBI_WAN_CODE_NOBI_APP_ID` | `OBI_WAN_CODE_NOBI_PRIVATE_KEY` | `OBI_WAN_OPENAI_API_KEY` · CI · Obi-Wan · Code Review | Contents read, pull requests write |
| Lint Eastwood | `LINT_EASTWOOD_APP_ID` | `LINT_EASTWOOD_PRIVATE_KEY` | `LINT_EASTWOOD_OPENAI_API_KEY` · CI · Lint Eastwood · Build Review | Contents write, pull requests write |
| RoboCop | `ROBOCOP_APP_ID` | `ROBOCOP_PRIVATE_KEY` | `ROBOCOP_OPENAI_API_KEY` · CI · RoboCop · Security Review | Contents and checks read, pull requests and issues write, code-scanning and Dependabot alerts read |

Set the numeric App IDs under **Actions → Variables**. Put the three complete App PEMs and the three matching OpenAI keys in both **Actions secrets** and **Dependabot secrets**. Each store needs the six values. Scope each OpenAI key to its reviewer's model and Responses access, including web search for Obi-Wan's major-upgrade reviews. Use the new application's own credentials throughout.

If registering new Apps, set `OBI_WAN_REVIEWER_LOGIN`, `LINT_EASTWOOD_REVIEWER_LOGIN` and `ROBOCOP_REVIEWER_LOGIN` to their actual bot logins, including `[bot]`. Configure the caller's publication settings after a preview on the same PR head. [AgentHub reviewer contracts](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/MAINTENANCE.md#-reviewers-and-alert-triage)

#### Production setup for an adopter

The template has no active production target. A deploying app supplies its own domain, Compose services, readiness checks, SSH host fingerprint and deployment credentials. Verify the shared release files against Infrastructure's `main`. Infrastructure owns shared ingress and TLS. Each app owns its authorized promotion to `env-prod` and keeps deployment credentials out of Dependabot. [Production setup and host preparation](../deploy/README.md#host-preparation-and-activation)


For a deploying app, set Actions variables `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`, `DEPLOY_HOST_FINGERPRINT` and optionally `DEPLOY_PORT` (default 22). Store `DEPLOY_SSH_KEY` and `DJANGO_SECRET_KEY` as repository Actions secrets. Configure outbound email variables and `DJANGO_EMAIL_HOST_KEY` for the selected mail backend. The workflow uses its job token for GHCR. The source template has no active `env-prod` branch. Create production configuration only when onboarding a real release target. [Deployment workflow](../.github/workflows/ci-deploy.yml)

<a id="-branch-protection"></a>

### Branch protection

#### Main branch required checks

Under **Settings → Rules → Rulesets**, recreate **Main Branch Protection** as an active branch ruleset targeting the default branch. The separate **Copilot review for default branch** ruleset is disabled in the source. [Template ruleset](https://github.com/VanillaIceCube/fullstack-template/rules/19855608)

| Rule | Active template value |
| --- | --- |
| Branch history | Block deletion and force pushes. |
| Pull requests | Require a PR and resolved review threads. Required approving review count is zero. Code-owner approval, stale-approval dismissal and last-push approval are off. The rule for extra approval on unattributed changes is enabled. |
| Merge methods | Merge commit, squash and rebase are allowed. Requiring branches to be up to date is off. |
| Bypass | One repository-role entry (role ID `5`) with **For pull requests only**. Review who holds that role in a new repo before granting the equivalent exception. |

Require the common, application, and reviewer profiles from GitHub Actions (integration `15368`). Preserve the exact names, spaces, and caller prefixes. Open fresh same-repository and Dependabot PRs to verify the contexts before activating them. The profile covers Gitleaks, development image builds, and scope-aware CodeQL jobs. A standalone Code Scanning `CodeQL` requirement would leave some PRs pending. [Required check profiles](https://github.com/VanillaIceCube/infrastructure/blob/main/.github/config/required-checks.json) · [Rollout and verification](https://github.com/VanillaIceCube/infrastructure/blob/main/docs/MAINTENANCE.md#main-branch-required-checks)

After the protected follow-up lands on `main`, verify that it emits `Dependabot Policy` on the current head before adding the requirement and enabling native auto-merge. Bring fork contributions onto a trusted same-repository branch for credentialed reviews. [Dependabot policy caller](../.github/workflows/ci-auto-merge.yml)

### Verify the new repository

#### Shared validator commands

From the application root, use a sibling Infrastructure checkout on the reviewed `main` revision for the shared validators.

```sh
npm ci --prefix ../infrastructure/.github --ignore-scripts --no-audit --no-fund
node ../infrastructure/.github/scripts/validate-workflows.js --audit
node --test ../infrastructure/.github/tests/integration/ci-orchestrator.test.js ../infrastructure/.github/tests/integration/uv-bootstrap.test.js
node ../infrastructure/.github/scripts/validate-repository.js
python deploy/production/build_bundle.py --check-parity
```

#### GitHub checks

1. Verify a same-repository PR and a Dependabot PR independently. Check each native review and child job on the current head. A blocking verdict must fail its child job. A skipped job provides no review evidence.
2. For a read-only ruleset audit, save the app's `main` ruleset and the head commit's check runs as JSON. Run `node ../infrastructure/.github/scripts/validate-reviewer-gates.js ruleset.json head-check-runs.json` from the app checkout.
3. After the authorized merge, check the default-branch CodeQL baseline. Run the three alert feeds and verify RoboCop can reconcile issues and their native fields. An empty feed should complete successfully. Check project and key attribution in OpenAI Usage when a model was called. [Pipeline triggers](WORKFLOWS.md)
