# Security Policy

## Scope

This covers `m3l-design`: the release payload (`source/`, `tokens.css` and
`SHA256SUMS`), the zero-dependency resolver in `source/lib/design-tokens.mjs`,
and the scripts in `bin/`. `bin/sync-design.sh` copies a release into another
repository, so a defect in it, or in the checksum list it verifies against,
reaches every consumer. A vulnerability in a consumer's own code is reported
to that consumer.

## Supported versions

| Version | Supported |
| --- | --- |
| Latest `vX.Y.Z` release | Yes |
| Anything else | No |

This is a two-owner project with one active author. Releases are immutable: a
published tag is never reused, and a fix ships as the next release. There is no
backport policy.

### Scope and duration of support

Support covers the latest release, the scripts in `bin/` and the CI that checks
them. A release is supported until the next one is published. From then on it
receives no fixes, security fixes included, and the remedy is to re-sync to the
latest release with `bin/sync-design.sh`. There is no fixed calendar duration
and no long-term-support line.

## Reporting a vulnerability

Use GitHub's [private vulnerability reporting](https://github.com/monte3l/m3l-design/security/advisories/new)
for this repository.

> [!IMPORTANT]
> Do not open a public issue for a suspected vulnerability.

Include the affected version, the steps to reproduce and the impact you think
it has. If you think `sync-design.sh` can write outside its target, or accept a
payload whose hashes do not match `SHA256SUMS`, name the exact path or step.

You should get an acknowledgment within 7 days, and you will hear back before a
fix ships.

## Response process

1. **Acknowledge** the report within 7 days.
2. **Triage.** Reproduce it, and decide its severity and scope: this repository, or a consumer's own code.
3. **Fix privately** in a security advisory's temporary private fork. A confirmed vulnerability of medium or higher severity is fixed within 60 days of confirmation, and a critical one as fast as a review allows.
4. **Request a CVE** through the advisory when the issue warrants one.
5. **Release.** The fix ships as the next release, which is a patch version unless it removes or renames something public. Consumers then receive a re-sync pull request from `monte3l/.github`.
6. **Publish** the advisory once the release is out, crediting the reporter unless they ask not to be. The default disclosure date is the day the release is published, and a reporter who wants a different date should say so in the report.

## Credit

A reporter of a vulnerability that is fixed and disclosed is credited in the
GitHub security advisory and the CHANGELOG line, unless they ask to stay
anonymous. There is no bug bounty. No vulnerability has been reported and
resolved yet.

## What you can and cannot expect

**What this project guarantees.** `bin/sync-design.sh` verifies a release with
`gh release verify`, `gh release verify-asset` and `SHA256SUMS` before it
writes anything, and writes only under `design/` in your repository. The
resolver and the docs kit have no dependency. Every release is immutable and
attested. See [`docs/assurance-case.md`](docs/assurance-case.md) for the
threat model.

**What it does not guarantee.** It does not review your repository, and it does
not guarantee that a consumer's own code is free of vulnerabilities. It states
that every text and UI pairing meets WCAG 2.2 AA, which is an accessibility
claim and not a security one. A copy that you edit by hand is no longer the
release, and `SHA256SUMS` will say so.

## Dependency and code-scanning findings

This is the policy for two kinds of automated finding: software composition
analysis (SCA), meaning known vulnerabilities and licenses in dependencies, and
static analysis (SAST), meaning CodeQL. It describes what is enforced today.

### What runs

| Check | When | On a finding |
| --- | --- | --- |
| Dependency Review (`dependency-review.yml`), required on `main` | Every pull request | Fails the PR if it adds or updates a dependency with a high or critical known vulnerability, or a license outside the allow-list in that file |
| CodeQL default setup, `javascript-typescript` and `actions`. The `main` ruleset's code-scanning rule requires its results | Every pull request and push to `main` | Fails the PR on a new alert of error severity or critical or high security severity, which is GitHub's default threshold. The ruleset then blocks the merge, with the exceptions below |
| GitHub secret scanning with push protection | Every push | Push protection blocks a push that holds a secret it recognizes. Secret scanning opens an alert on one already in the repository |
| Secret scan (`secret-scan.yml`), run by Betterleaks. Its `Secret scan` check is required on `main` | Every pull request and push to `main`, and weekly over the full history, with merge commits and commit messages | Fails the PR. After a push to `main` or in the weekly run, fails that run |
| ScanCode (`scancode.yml`) with `policies.yml` | Every push and pull request | Fails the check on a license in a file that the policy does not list. Not a required check, because the action is still beta |
| Dependabot alerts, security updates and version updates (`dependabot.yml`) | Weekly, for GitHub Actions and the `tools/fuzz` and `tools/lint` npm directories | Opens an update PR. An alert on a locked dependency published after a merge is how a late advisory is caught |
| zizmor and actionlint (`workflow-lint.yml`) | Every change to a workflow | Fails the check. It runs only when a workflow changes, so it cannot be a required check |

GitHub [does not apply the CodeQL rule](https://docs.github.com/en/code-security/concepts/code-scanning/merge-protection#exceptions-and-limitations)
to a Dependabot pull request that default setup analyzes, or to a merge queue
group. An alert there does not stop the merge, but `main` is scanned after it.

### Remediation thresholds

| Finding | Threshold |
| --- | --- |
| A critical or high SCA vulnerability | A PR that introduces one does not merge. One published against a dependency already locked is fixed (update, replace or remove) within 60 days of Dependabot raising it |
| A medium SCA vulnerability | Fixed within 60 days, through a dependency update |
| A low SCA vulnerability | Fixed in the normal course of dependency updates, with no deadline |
| A license outside the allow-list | A PR that adds one does not merge. Either the dependency is removed, or the license is added to the allow-list in the same PR with the reason in its description |
| A SAST (CodeQL) alert | A new alert of error severity or critical or high security severity blocks the PR, except a Dependabot PR, where GitHub does not apply the rule. One in merged code at medium or higher is fixed within 60 days of triage. A dismissed alert records its reason in GitHub |

Dependency Review and Secret scan are required checks in the `main` ruleset, so
a pull request that fails one cannot merge. A release is cut from `main`, so
nothing that failed them reaches a release. The ruleset's code-scanning rule
holds back a CodeQL alert the same way, with the exceptions above. ScanCode and
the workflow linters are not required, and a reviewer treats a failure in any of
them as blocking.

`secret-scan.yml` downloads the Betterleaks release archive and checks it against
a SHA-256 written in the workflow before it unpacks it. The job holds a read-only
token and no secret. Dependabot does not read that pin, so it is moved by hand,
version and digest together.

### Process

1. **Identify.** The checks above, plus Dependabot and GitHub security advisories.
2. **Prioritize.** Severity first, then whether the code ships. The release payload has no dependency, so a finding in an npm tool directory (`tools/fuzz` and `tools/lint`, which run only in the `Checks` lane) affects CI, not a consumer.
3. **Remediate.** Update, replace or remove the dependency by moving its pinned version.
4. **Accept, only when nothing else works.** A finding that does not affect the project and has no patched version is dismissed in GitHub with its reason, and a vulnerability judged not exploitable is recorded under the next heading.

### Vulnerabilities that do not affect the project

An [OpenVEX](https://openvex.dev) document would state which published
advisories do not affect the release payload and why. None is needed today: as
of 2026-11-17 GitHub reports no open Dependabot alert and no open code-scanning
alert, and no advisory has been judged not exploitable. When one is, the
statement is added at `docs/m3l-design.openvex.json` in the same PR that
dismisses the alert, with the reasoning in its description. The payload
declares no dependency and bundles none.

## Secrets and credentials

This is the policy for the secrets this repository uses: how they are stored, who can reach them and when they are replaced. The first rule is to hold as few as possible.

### What the project does not store

- **No signing key for artifacts.** Releases are attested through GitHub's Sigstore integration, with no key to hold.
- **No personal access token.** Where a job needs more than `GITHUB_TOKEN`, it mints a short-lived GitHub App installation token instead.
- **No registry credential.** Nothing is published to npm or any other registry.

### Inventory

As of 2026-12-16, read from the workflows and from the GitHub API, which lists secret names and never values. The rows for `DEPENDABOT_APP_*` and `SLACK_ALERTS_WEBHOOK_URL` were added on 2026-12-30, from the workflows and `blueprint/` in `monte3l/.github`:

| Secret | What it is | Stored at | Used by | Scope and expiry |
| --- | --- | --- | --- | --- |
| `RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY` | Client ID and private key of the `monte3l-release` GitHub App | Secrets of the `release` environment, which deploys from `main` only | `release.yml`: the prepare job opens the release pull request, tags the released commit and creates the draft release. The finalize job publishes the draft, then tells `monte3l/.github`. Every job that reads them runs in the `release` environment | Each job mints its own token, which lasts an hour. The prepare token is limited to this repository with `contents: write`, `pull-requests: write` and `workflows: write`. The publish token is limited to this repository with `contents: write` and `workflows: write`, and is made after every other step of its job. The token that tells `monte3l/.github` is limited to that repository with `contents: write`. `workflows: write` is needed because GitHub refuses to create or publish a release without it when a workflow file changed on `main` after the released commit, and `GITHUB_TOKEN` cannot have it. The App is installed in every organization repository. The private key has no expiry date in GitHub and is rotated by hand every year |
| `JANITOR_APP_CLIENT_ID`, `JANITOR_APP_PRIVATE_KEY` | Client ID and private key of the `monte3l-env-janitor` GitHub App | Secrets of the `env-janitor` environment, which deploys from `main` only | `environments.yml`, the weekly cleanup | The token it mints is limited to this repository, and never reaches repository secrets. The private key has no expiry date in GitHub and is rotated by hand every year |
| `DEPENDABOT_APP_CLIENT_ID`, `DEPENDABOT_APP_PRIVATE_KEY` | Client ID and private key of the organization's Dependabot auto-merge GitHub App | Organization Dependabot secrets, with access for all repositories. GitHub gives a Dependabot secret only to a run that Dependabot starts | `dependabot-automerge.yml`, which passes them by name to the shared `dependabot-merge.yml` in `monte3l/.github`, to approve a patch or minor Dependabot update, except one to a [sensitive tool or folder](https://github.com/monte3l/.github/blob/main/blueprint/README.md#dependabot-auto-merge), and turn on auto-merge | The token it mints is limited to this repository: `contents: write`, `pull-requests: write`, `workflows: write`. The private key has no expiry date in GitHub and is rotated by hand every year |
| `SLACK_ALERTS_WEBHOOK_URL` | An incoming webhook of a Slack channel | Secret of the `slack-alerts` environment, which deploys from `main` only | `failure-notice.yml`, to post one line when a workflow run on `main` fails or times out | It posts to that channel and reads nothing |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | A Cloudflare API token and the account id | Secrets of the `docs-cloudflare` environment, limited to `main` | Nothing. No workflow reads them since this repository stopped publishing a docs site (tracker: M3L-298). They are deleted with the environment | The token is limited to Workers Scripts and Routes on the `monte3l.com` zone, and is issued with a TTL of one year at most |
| `GITHUB_TOKEN` | GitHub's automatic per-run token | Created for each run | Every workflow except `failure-notice.yml`, whose token has no permission | Every workflow sets `permissions:` at the top, a job that needs more sets its own, and the repository default is read-only. In `release.yml` the `package` job holds `contents: write` to attach assets to the draft, and the finalize job holds `id-token: write` and `attestations: write` to attest them, and `contents: write` to attach the attestation bundle. Publishing uses the release App's token instead. In `release-queue.yml` the one job holds `actions: write` to cancel older `Release` runs that still wait for an approval at `Prepare`. In `labeler.yml` the one job holds `pull-requests: write` to add labels, and in `scorecard.yml` the one job holds `security-events: write` to upload its results and `id-token: write` to publish them |

### Storing

- A secret lives only in GitHub's Actions or Dependabot secrets, at the narrowest scope that works. It never goes in a file, a repository variable or a log.
- Secret scanning and push protection are on, and Betterleaks scans every pull request and push to `main` in `secret-scan.yml` (`.betterleaks.toml`). It needs no secret.

> [!NOTE]
> The janitor and release App secrets, the Slack webhook and the unused Cloudflare secrets are secrets of the `env-janitor`, `release`, `slack-alerts` and `docs-cloudflare` environments, each limited to `main`, so only a job running on `main` in that environment can read them. No organization secret of those names is shared with this repository. The Dependabot App keys are **organization Dependabot secrets**, because a run that Dependabot starts reads no Actions or environment secret. No other run can read them. No **organization** Actions secret is shared with this repository. The control on what reaches `main`, where the environment secrets can be read, is review: the `main` ruleset requires one approval from someone with write access other than the author, so one owner cannot merge a workflow change alone. The exception is a patch or minor Dependabot update, which can move the commit an action is pinned to: the auto-merge App approves it, and it merges once the required checks pass. An update to a sensitive tool or folder is not part of that exception and waits for an owner.

### Accessing

- Only the two organization owners, `enri3l` and `giulmonte`, can create, replace or delete a secret. GitHub never shows a stored value back. The organization requires two-factor authentication, by authenticator app or hardware key (see [`CONTRIBUTING.md`](CONTRIBUTING.md#account-security)).
- No fork pull request receives a secret, and no workflow uses `pull_request_target`. `failure-notice.yml` is the one `workflow_run`: it has no checkout and no action, reads event data only through `env`, and skips a run from a fork.

### Rotating

1. **At once** when a secret is exposed or suspected to be, or when someone with access to it leaves or loses a device that held a key.
2. **A credential that can expire is issued with an expiry of at most one year.** That is the Cloudflare token, until it is deleted with its environment.
3. **A credential that cannot expire is replaced at least once a year.** That is the three GitHub App private keys. For the janitor and release Apps, generate a new key in the App's settings, store it with [`bin/env-secrets.sh`](https://github.com/monte3l/.github/blob/main/bin/env-secrets.sh)` set JANITOR_APP_PRIVATE_KEY` or `set RELEASE_APP_PRIVATE_KEY`, which writes it to the `env-janitor` or `release` environment of every repository that has one, delete the old key, then run the workflow that uses it to prove the new one works. Those two keys and the Cloudflare token were last rotated on 2026-12-01, and the two keys are next due on 2027-12-01. The Dependabot App's key is replaced the same way, except that an owner stores it in the organization's Dependabot secrets, which that script does not write. No workflow reads the Cloudflare token any more, so it is deleted rather than rotated.
4. A rotation is recorded in the PR or issue that makes it, never with the value.

To compare this inventory with what is set, list names and dates with `gh api orgs/monte3l/actions/secrets`, `gh api orgs/monte3l/dependabot/secrets`, `gh api repos/monte3l/m3l-design/actions/organization-secrets` and `gh api repos/monte3l/m3l-design/environments/ENVIRONMENT/secrets` for `release`, `env-janitor`, `slack-alerts` and `docs-cloudflare`. `bin/env-secrets.sh check` in `monte3l/.github` does the same for the environment secrets of every repository and flags a copy a rotation missed.

## Accepted OpenSSF Scorecard findings

Background, not policy: this explains the Scorecard results for anyone who
looks them up. `scorecard.yml` runs weekly and surfaces its findings as Code
Scanning alerts. The ones below are dismissed as deliberate or time-based, not
defects. Do not "fix" the first one into a standing bypass.

| Check | Score | Why it stays |
| --- | --- | --- |
| Branch-Protection | 8 | The top tier asks for two approvals and a code-owner review. The organization has two members and will stay at two, so a PR has one reviewer who is not its author, and requiring two would block every merge unless a standing bypass existed. The `main` ruleset has an empty bypass list on purpose. Code-owner review is off so that the dependency-update App's approval counts for a patch or minor Dependabot PR outside the sensitive tools and folders, and a person who is not the author still approves every other change. Every other protection is on: one approval, approval of the last push, stale-review dismissal, resolved review threads, a merge queue, required checks, code scanning, signed commits, and no force-push or deletion |
| Maintained | 0 | Scorecard scores any repository under 90 days old as 0. This one was created on 2026-10-11, so it resolves itself on 2027-01-09 |

Signed-Releases scores 10 (scan of 2026-11-29), so it is not a finding. Scorecard
credits each of the last five releases for being immutable, and every release
since v1.3.3 also carries its attestation bundle (`vX.Y.Z.sigstore.json`) as an
asset. No provenance file is needed for the top score.

Fuzzing is not a finding either. Scorecard credits only OSS-Fuzz,
ClusterFuzzLite or, for JavaScript, a `fast-check` import in a `.js` file, so
the property-based fuzz tests that take outside text (commit messages and paths
in `check-payload-commits.mjs`, and the docs kit's Markdown renderer) live in
`tools/fuzz/properties.js` and run in the `Checks` lane. The seeded tests in
`test/docs-kit/*.property.test.mjs` need no library and stay as they are.

The OpenSSF Best Practices badge is at Silver, with Baseline levels 1 to 3 met,
at [project 15706](https://www.bestpractices.dev/projects/15706). The answers
are kept in `.bestpractices.json`.
