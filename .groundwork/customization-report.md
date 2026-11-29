# Customization report

Written 2026-11-29 by `/customize` (adopt mode, inventory schema 6, m3l-groundwork 1.6.1). It replaces the 2026-10-22 report, which the CLI re-run deleted from the working tree. The work is on branch `chore/customize-2026-11-29` in a worktree off `origin/main`. **Nothing has been pushed.**

## Interview answers

| Question | Answer | Status |
| --- | --- | --- |
| Project kind | library | Confirmed. The survey had no `package.json` evidence, so there was nothing to pre-select; it matches the earlier runs |
| Runtime target | both | Confirmed |
| Tests mandatory in the gate | yes | Confirmed |
| CI depth | thorough | Confirmed |
| Agents kept | `Explore`, `code-reviewer`, `silent-failure-hunter`, `test-author`, `code-implementer` | Corrected: the two writers were dropped in both earlier runs and are kept now |

## Round 1: what changed

- **Skill upgrade (before Round 1):** the project-local `/customize` was 1.1.0 and the CLI staged 1.6.1. `.claude/skills/customize/` now holds the 1.6.1 copy: the router, `add-pack.md`, `pack-install.md`, `update.md` and the new `status line theme` step. `disable-model-invocation: true`, added on 2026-10-22, was restored in its frontmatter.
- **Baseline additions:** 2 of the 52 staged files were installed, `.claude/agents/test-author.md` and `.claude/agents/code-implementer.md`. Both were rewritten for this repository (see Needs a human read).
- **Conflicts:** all 20 kept as this repository's own versions: 12 harness files (`Explore`, `code-reviewer`, `silent-failure-hunter`, three guards, `settings.json`, five skills), `CLAUDE.md`, `README.md`, `.gitignore`, `.node-version`, `.github/dependabot.yml`, `dependency-review.yml` and its config, and `docs/research/harness-refresh.md`.
- **Packs**, each installed in part and recorded in `.groundwork/installed-packs.json`:
  - `harness-extras`: `guard-shell-portability.mjs`.
  - `statusline`: the `subagent-rows` mod. The `statusLine` key was already identical.
  - `worktrees`: `repair-core-bare.mjs`.
- **Status line theme question:** not asked. The rule skips it when the project keeps its own `statusline.mjs`.
- **Removed:** the deprecated `subagentStatusLine` key and `.claude/hooks/subagent-statusline.mjs`, because Claude Code removed the setting. The `subagent-rows` mod replaces them.
- **Plugins:** `typescript-lsp@claude-plugins-official` was enabled and then removed again: the owner disables it in `~/.claude/settings.json`, and a project entry overrode that choice. The six existing entries were confirmed and none was removed.
- **Added by hand:** `test/harness-shell-portability.test.mjs` (25 tests) and `CLAUDE.md` rows for the new hooks, mod and agents.
- **Gates after Round 1:** the full `node --test` run with the 80% coverage gate exits 0 (86.7% lines, 86.0% branches), Biome with `--error-on-warnings`, `bash -n` and shellcheck, `reuse lint`, `node bin/build-design-tokens.mjs --check`, `node source/docs-kit/build.mjs --check` and `claude plugin validate` on the mod all pass.

## Round 2: guidance sweep

Only `harness-guidance` ran. `typescript-guidance` was skipped: the repository has no TypeScript and the skill is not installed. Five facet agents checked every prior claim against Claude Code 2.1.332, using the CHANGELOG for 2.1.316 to 2.1.332. The tracker `docs/research/harness-refresh.md` is stamped `last-verified=2026-11-29`, `claude-code-version=2.1.332`.

**Applied**, each confirmed by the owner and tested:

- `guard-shell-portability.mjs` is registered on `PreSkillShellCommand` (matcher `Bash|PowerShell`, `timeout: 30`, `onFailure: block`). `PreToolUse` never sees a skill's inline shell commands, and `creating-prs`, `writing-commits` and `release` use them. The event carries the command in `tool_input.command`, which the hook already reads, and two new tests cover that payload. It needs Claude Code 2.1.332 or later: v2.1.331 and older show an "Unknown hook event" warning dialog.
- `permissions.deny` gains `Read(**/.env)`, `Read(**/.env.*)`, `Read(**/secrets/**)` and matching `Edit(...)` rules. The old `./` rules matched the working directory only, and a `Read` deny does not cover `NotebookEdit`. No tracked file matches the new globs.
- `subagentStatusLine` removed (above).

**Where the findings disagreed with what Rounds 0 and 1 shipped, or with the tracker:**

- The 2026-10-22 claim that `claude --debug` reports unknown agent frontmatter fields is not confirmed: the docs only say unknown fields are ignored.
- The hooks page now lists 34 events, not 33, with `PreSkillShellCommand` the one confirmed addition.
- The first-hand CHANGELOG puts the `subagentStatusLine` removal under 2.1.323. A summarizing fetch said 2.1.324, and two agents disagreed on the version that gave compaction hooks `agent_type` (2.1.321 or 2.1.324). Only the first-hand reading was recorded.
- The `statusline` pack's notes say to keep a deprecated `subagentStatusLine` untouched and ask before removing it. You chose to remove it, and the sweep then showed that Claude Code has removed the setting, so the key had no effect anyway.
- The effort page's `low` for subagents still does not fit Haiku 5.5, as before.
- No finding overrode an interview answer.

**Deferred**, in the tracker's open items:

- The SessionStart `clear|fork` matcher gap, unchanged from the earlier runs.
- `token-change-reviewer` and `brand-markdown-reviewer` pin no `model`. This stays the owner's choice.
- The writers' write scope is stated in the prompt only. No official guidance covers a tests-first writer, and restricting a subagent's write paths needs a `PreToolUse` hook.
- No documentation says whether `mcpServers: [context7]` resolves when context7 comes only from a plugin.

## What Step 0 found that the CLI's report missed

- The survey lists 10 hooks and misses `block-generated.sh`, `release-guard.sh` and `verify-after-edit.sh`, so there were 13. The harness grade was right: 65 of 65 wiring checks before this run.
- It reported "Git hooks: none" and "Test runner: unknown". The deep read found no local hooks at all, and CI gates pull requests with `node --test` at an 80% coverage floor.
- It gave no kind or package-manager evidence: there is no `package.json`, and the linter and deploy tools live in `tools/`.
- Two conflicts were new since 2026-10-22: `.node-version` (24 here, 26 in the baseline) and `dependency-review-config.yml` (wrangler and sharp exemptions instead of lightningcss).
- `CLAUDE.md` says Biome lints "all the JavaScript", but `biome.json` limits it to `bin/`, `scripts/`, `test/`, `source/lib/`, `source/docs-kit/` and `docs.config.mjs`, so `.claude/` is not linted. Not fixed here.
- `CONTRIBUTING.md` says "branch off `main`" and never mentions the worktree rule that `guard-shared-checkout.mjs` enforces. It omits three CI checks from its list, and no document states a policy for AI-assisted contributions. Not fixed here.
- `guard-shared-checkout.mjs` blocks every write in the main checkout, `.groundwork/` included, so this run had to work in a worktree.

## Needs a human read

- **`.claude/agents/test-author.md` and `.claude/agents/code-implementer.md`** were rewritten for `node:test` and this repository's gates, not mechanically retargeted. Read the write scopes and the gate lists. Neither sets `permissionMode`, so their edits prompt you in the default session mode, but a session started in `acceptEdits`, `bypassPermissions` or `auto` overrides the field and lets them write without asking. Their write scope is stated in the prompt only and no hook enforces it.
- **`.claude/hooks/guard-shell-portability.mjs`, `.claude/hooks/repair-core-bare.mjs` and the two `subagent-rows` scripts** gained an inline SPDX header, which the verbatim pack copies lack, so a later `--update` will see them as changed. Review the diff against the staged copies.
- **`.claude/skills/subagent-rows/hooks/register.mjs` differs from the pack in substance.** An automated security review of the commit found that the mod, unlike the `subagent-statusline.mjs` it replaced, did not strip control characters from an agent's name or effort, so an escape sequence in an agent file could reach the terminal. The pre-fix module was confirmed to leak a BEL and an OSC introducer. The file now inlines the old script's `sanitizeDisplayText` and applies it to the label and a string `effort`, and a row whose label cleans to nothing is left to Claude Code. `test/harness-subagent-rows.test.mjs` (10 tests) holds it. The groundwork pack ships the unsanitized version, so this is worth reporting upstream.
- **`Read(**/.env.*)`** also matches `.env.example`, which the secret guard tells people to author. The old `./.env.*` rule already did this at the repository root.
- **`guard-shell-portability.mjs` is fail-closed** (`onFailure: block`) on both `PreToolUse` and `PreSkillShellCommand`. A crash in it blocks every Bash call and every skill that runs inline shell until fixed.
- `round1.mechanicallyRetargeted` is empty: both agents were tailored by hand. The retargeted gates were run once (`node --test`, Biome, shellcheck, `reuse lint`, the token and docs checks) and all passed, so none is reported as not exercised.

## Assumed, not answered

- Plugins 8 to 10 (`claude-code-setup`, `agent-sdk-dev`, `mcp-server-dev`) were offered and not selected, so the answer was recorded as dismissed and none was enabled.

## Packs

| Pack | Result |
| --- | --- |
| `harness-extras` | Installed in part: `guard-shell-portability.mjs`. `guard-readonly-bash.mjs` skipped because it imports `bin/lib/agent-roster.mjs`, which this repository does not have; `guard-readonly-agent-bash.mjs` covers the reviewers. The two compaction hooks stay as the repository's own versions |
| `statusline` | Installed in part: the `subagent-rows` mod. `statusline.mjs` and `statusline-layout.mjs` stay the repository's own |
| `worktrees` | Installed in part: `repair-core-bare.mjs`. `ensure-worktree-deps.mjs` (pnpm) and `guard-worktree-only.mjs` (`src/` and `tests/`) were skipped, and so were the `working-in-worktrees` skill and `.worktreeinclude` |
| `github` | Already installed; untouched |
| `supply-chain`, `quality`, `claude-github` | Declined, as before: `gitleaks.yml` and `scorecard.yml` already exist, the gate runner and agent do not fit, and the Action needs a secret and spends API credits |
| `frontend`, `service` | Not offered as relevant to a library |
| `licensing`, `publishing` | Fresh-only, so adopt mode cannot install them. REUSE and release-please cover this repository |

## Plugin follow-ups

- Not enabled: `typescript-lsp@claude-plugins-official`. This repository has no TypeScript, and the owner disables the plugin in `~/.claude/settings.json`, which a project entry would override.
- The other six entries still need a one-time `claude plugin install <id> --scope project` on a machine that lacks them: `context7`, `skill-creator`, `github`, `claude-md-management`, `security-guidance` and `claude-security`, each `@claude-plugins-official`. Official-marketplace plugins auto-update by default, so their code can change on disk without a review.
- Prerequisites named by enabled plugins: `security-guidance` needs Python 3.8 or later and `claude-security` needs Python 3.9 or later on `PATH`.
- Context7 is now load-bearing: `code-implementer` declares `mcpServers: [context7]`, which resolves to nothing without it.

## Per-user follow-ups

- **Notifications:** Claude Code sends a desktop notification by itself only in Ghostty, Kitty and iTerm2. Ghostty is the terminal on this machine, so nothing is needed here. In another terminal, set `"preferredNotifChannel": "terminal_bell"` in `~/.claude/settings.json`.
- **Fewer permission prompts:** after a few sessions, run `/fewer-permission-prompts` to propose an allowlist for `.claude/settings.json`.
- **Dependabot grouping:** not applied, because adopt mode never applies it. `.github/dependabot.yml` already has two `npm` entries (`/tools/deploy` and `/tools/lint`) with their own cadence and a one-day cooldown, so the root block is not offered. There is no pnpm lockfile, so the unconfirmed pnpm support does not apply.

## Coverage gaps

- No domain-map gap. The repository has no TypeScript, ESLint, vitest or `tsconfig` files, so nothing is `uncovered`.
- The tracker lists what the sweep did not read: CHANGELOG entries 2.1.309 to 2.1.315, the `extraKnownMarketplaces` schema and the sandbox page, most of the permissions reference, and one article published on `claude.com`.

## Harness grade

`check-harness.mjs` was copied from the staged baseline to `.groundwork/grade/`, run from the worktree root, and removed: 74 of 74 wiring checks pass (65 before this run), the rubric scores 97% over 65 checks, and `claude plugin validate` reports no findings. The two warnings are the known `model-pin-currency` items for `brand-markdown-reviewer` and `token-change-reviewer`, which the owner chose to leave unpinned.

## `.gitignore`

Added `!.groundwork/installed-packs.json`, `!.groundwork/groundwork.lock.json`, `!.groundwork/answers.json` and `!.groundwork/base/` to the existing `.groundwork/*` rule, on your answer. Only `installed-packs.json` exists today. The staged `.staged` copies, the inventory and the decisions file stay ignored, so a teammate's clone holds the two reports and the pack ledger but no `.groundwork/inventory.json`, which Step 0.1 answers with the re-run advice.
