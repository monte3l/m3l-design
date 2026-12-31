---
name: triaging-ci
description: >-
  Diagnose a CI failure via gh CLI: resolve the failing run, fetch logs, map the
  failure to its pipeline step, report root cause plus the exact local repro
  command, and present 3-5 fix options. Use for /triaging-ci, "why did CI fail",
  "CI is failing", "the build is red", "find the root cause of a failing
  build", "debug the CI run", or a specific run ID/URL. GitHub stance: gh CLI.
allowed-tools: Bash(gh run list *) Bash(gh run view *) Bash(git rev-parse *)
---

Diagnose why a GitHub Actions CI run failed by fetching its logs via `gh` and
mapping the failure back to the specific pipeline step and root cause, then
present 3–5 solution options for the user to choose from. This skill does not
apply fixes — it ends with options, not actions.

## Steps

### 1 — Resolve the run

If the user provided an explicit run ID or URL, extract the numeric ID from it.

Otherwise, find the most recent failed run on the current branch. Resolve the
branch first, then pass it as a literal (a `$(...)` inside the `gh` command
would not match the pre-approved `allowed-tools` pattern):

```bash
git rev-parse --abbrev-ref HEAD
gh run list --branch <branch> \
  --limit 5 \
  --json databaseId,status,conclusion,name,createdAt
```

Pick the most recent entry whose `conclusion` is `"failure"`.

If no failed run exists on the current branch (empty result or all passing), widen
the search to the 10 most recent runs across all branches:

```bash
gh run list --limit 10 \
  --json databaseId,status,conclusion,name,headBranch,createdAt
```

If a failed run exists in the broader search, proceed with that run and note the
branch it came from. If no failed run exists anywhere in the recent history, report
that clearly and stop — there is nothing to triage.

**Zero runs at all (not even queued) is a different problem from a failed
run** — a dropped webhook event, not a code failure. If a push landed but no
run was ever created for its head SHA, first confirm it isn't isolated to
this push — check whether a different, unrelated PR pushed around the same
time shows the identical gap. If so, it's likely a one-off delivery drop,
not a repo config problem; a safe, reversible fix is an empty-commit push
(`git commit --allow-empty -m "chore: retrigger CI"`) to fire a fresh event,
rather than auditing Actions permissions or workflow triggers.

### 2 — Fetch the failing job logs

Pull only the logs from steps that failed:

```bash
gh run view <id> --log-failed
```

If that command returns nothing (the run was cancelled, or all steps are
technically "successful" but a post-step failed), fall back to the full log:

```bash
gh run view <id> --log
```

Do not reproduce the entire log output — find and keep only the region around
the first failure, typically the last 50–100 lines before the run aborted.

### 3 — Map to the pipeline step

`.github/workflows/verify.yml` is the required gate: its `Checks` job runs the
steps below in order, `node-lts-1` and `node-lts-2` repeat the generated-file,
docs and test steps on Node 24 and 22, `Payload commit types` and `DCO sign-off`
check the commits, and the aggregate `verify` job only reports that a lane
failed. Find the step name the
log prints just before the failure (`gh run view <id> --log-failed` groups
output by job and step), then reproduce with the matching command:

| Failing step (job)                                                              | Local reproduction                                                        |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Generated files are current (`Checks`)                                          | `node bin/build-design-tokens.mjs --check`; fix by running it without `--check` and committing `tokens.css` and `SHA256SUMS` |
| SHA256SUMS matches the payload (`Checks`)                                       | `sha256sum -c --quiet SHA256SUMS` (`shasum -a 256 -c SHA256SUMS` on macOS) |
| Docs links resolve and docs match the payload (`Checks`, `node-lts-1`, `node-lts-2`) | `node bin/check.mjs`                                                 |
| Tests and coverage (`Checks`, `node-lts-1`, `node-lts-2`)                       | `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=80` (add `--test-name-pattern=<name>` to a plain `node --test` to isolate one) |
| Script syntax and shellcheck (`Checks`)                                         | `bash -n bin/*.sh && shellcheck bin/*.sh`                                 |
| JavaScript lint (`Checks`)                                                      | `npm ci --ignore-scripts --prefix tools/lint` once, then `tools/lint/node_modules/.bin/biome lint --error-on-warnings .` |
| Property-based fuzz tests (`Checks`)                                            | `npm ci --ignore-scripts --prefix tools/fuzz` once, then `node --test tools/fuzz/properties.js` |
| JSON files parse (`Checks`)                                                     | `find source artifact -name '*.json' -print0 \| xargs -0 -n1 jq empty`    |
| Check every commit in the pull request is signed off (`DCO sign-off`)           | `git log --no-merges --format='%h %(trailers:key=Signed-off-by,valueonly)' origin/main..HEAD`; fix with `git rebase --signoff origin/main` |
| Check the commit types against the files changed (`Payload commit types`)       | `EVENT_NAME=pull_request BASE_SHA=<sha> HEAD_SHA=<sha> node bin/check-payload-commits.mjs`, with full SHAs |
| Check lane results (`verify`)                                                   | Aggregate only. Read the job that failed instead                          |

The other workflows are separate checks, not part of `verify`:

- `REUSE` → `reuse lint`
- `Commit lint` → no local command; compare the pull request title and each
  commit subject with the `pattern` in `.github/workflows/commit-lint.yml`
- `Workflow lint` (actionlint, zizmor; runs only when `.github/workflows/**`
  changes) → run actionlint with the `docker run` line in
  `.github/workflows/workflow-lint.yml`, which holds the pinned version
- `Dependency Review`, `Secret scan`, `Scorecard` and `CodeQL` have no local
  command; read the action's own log and the alert it links

If the failing step is not in the table, the workflow changed since this was
written; read the step's `run:` line in the workflow file and use that.

### 4 — Report the diagnosis

Output a concise structured report — no prose padding:

```
## CI Triage — Run #<id>

**Failed step:** <step name>
**Reproduce locally:** <exact command, e.g. `node --test`>
**Root cause:** <one sentence>
**Error excerpt:**
<quoted lines from the log — enough to identify the file/rule/test>
**Assessment:** <Real failure | Likely flake — explain why>
```

A "likely flake" is a transient runner issue: network timeout downloading
dependencies, OOM on a large test run, a GitHub-side runner error, or a retry
that would probably pass. Everything else is a real failure requiring a code fix.

### 5 — Present solution options

After the diagnosis, present 3–5 solution options in a separate
`## Solution Options` section so the diagnosis stays readable on its own. For
each option include: a one-line description, the exact command or change
needed, and the main tradeoff. Do not apply any fix — leave the choice to the
user.

If triaging several failed runs in one pass, write the per-run reports to a
file and keep the chat reply to a short summary table — don't paste every
report inline.
