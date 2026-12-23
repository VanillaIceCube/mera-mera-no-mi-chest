# 🛠️ Mera Mera no Mi Chest maintenance

<a id="mera-mera-no-mi-chest-maintenance"></a>

<a id="scope-and-ownership"></a>

## 🧭 Scope and ownership

FullStackTemplate owns the application blueprint and the example pipelines inherited by Mera Mera no Mi Chest, Notoli and MacroMapper. Infrastructure maintains shared CI, scanners, release tooling and project membership. AgentHub handles PR reviews, issue classification and security alert triage. Each adopting app owns its triggers, permissions, credentials and required checks. [Shared CI contracts](https://github.com/VanillaIceCube/infrastructure/blob/main/docs/MAINTENANCE.md#shared-ci-for-applications) · [Reviewer contracts](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/MAINTENANCE.md#-reviewers-and-alert-triage)

The [CI orchestrator](../.github/workflows/ci-orchestrator.yml) calls each reviewer directly when [PR reviews are enabled](SETUP.md#agent-switches). All three jobs wait for the same applicable checks and receive identical gate results and filtered reports. Match the repository read permissions on all review and AI triage callers. Keep each publisher’s credentials separate. Agent Hub owns [evidence collection and review publication](https://github.com/VanillaIceCube/agent-hub/blob/main/docs/WORKFLOWS.md#ai-reviews).

<a id="shared-changes"></a>

## 🔄 Shared changes

Record which repositories need the change, which already meet it, and which can be excluded. Give each deferral an owner, tracking issue and acceptance condition. Verify the canonical implementation first, then each approved adoption through its own reviewed PR, required checks and release criteria. Keep links to that evidence on the parent ticket. Close it after each required adoption is verified or the owner explicitly accepts the tracked deferral. [Ticket relationships and completion](TICKETS.md)

When consolidating tickets, link the original issues and retain unique decisions, assignees, fields and historical evidence. Keep independently actionable or security-managed work on its own ticket.

### Main-first releases

Ordinary source merges through reviewed `main` before exact-tree promotion through
the repository's existing `env-prod` process. A promotion merge may have a different
SHA while preserving the exact reviewed tree. Keep required CI, reviewers, owner
authorization and readiness checks. An explicitly owner-authorized narrow deployment
experiment must return its production-only changes and history promptly to main
through review before ordinary promotion resumes. Preserve newer main work and
both histories; never reset or force-push to manufacture parity.

Audit branch heads, ancestry and file differences separately. Main may remain ahead
while prerequisites or acceptance are unfinished; record held work and tracking
links rather than activating deferred changes to equalize hashes. Verify source-tree
parity and deployment acceptance when both branches are ready. An absent production
branch does not authorize creating one. FullStackTemplate remains an onboarding
example without an active production target. History reconciliation never authorizes
deployment. Infrastructure's existing owner-triggered gateway promotion decision
and separate initial host setup scope remain in force.

Flag shared changes in the owning repository and identify affected callers before expanding the rollout. [Setup and permissions](SETUP.md) · [File placement](ARCHITECTURE.md)
