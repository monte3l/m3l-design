
# Harness refresh tracker

<!-- harness-refresh: last-verified=2026-12-29 claude-code-version=2.1.358 -->

Living record of `harness-guidance` (refresh mode) sweeps — the per-facet,
per-source state a run diffs against, so each sweep reports what
**changed** since the last one instead of rediscovering the whole `.claude/`
surface from scratch. Updated **in place** on every run, never as a new
dated file.

First sweep: 2026-10-20, run from `/customize`. Second sweep: 2026-10-22, also
from `/customize`. Third sweep: 2026-11-29, from `/customize` (groundwork 1.6.1).
The Claude Code CHANGELOG was read for 2.1.295 to 2.1.308, and on 2026-11-29 for
2.1.316 to 2.1.332 (`changelog read back to 2.1.295`), and on 2026-11-30 for
2.1.309 to 2.1.314 (2.1.313 and 2.1.315 have no section). Anything older is covered through
the docs pages below, not the changelog. Fourth sweep: 2026-12-29 (tracker: M3L-409), changelog
2.1.333 to 2.1.358, with the monthly audit of `CLAUDE.md`, rules, skills and agents.

## Outstanding drift

Fourth sweep, 2026-12-29. Applied in the same change, each approved by the owner:

| Finding | Where | Fix |
| --- | --- | --- |
| On macOS and Linux, Claude Code withholds Grep and Glob from an agent that also lists Bash, so every `Explore` search went through Bash and the read-only guard asked | `.claude/agents/Explore.md` | Bash removed from `tools` |
| `Explore` loaded `CLAUDE.md`, because only the built-in one skips it | `.claude/agents/Explore.md` | `omitClaudeMd: true` |
| Auto-merge was armed without asking, and the approval rule was described wrongly | `.claude/skills/creating-prs/SKILL.md` | Ask first; one approval from someone other than the last pusher |
| Comparison with local `main`, model names in the examples, and commit types that contradicted the payload rule | `.claude/skills/writing-commits/SKILL.md` | `origin/main`, a placeholder, and a table split by payload |
| Fewer checks than CI runs, an old step name and an old actionlint version | `.claude/skills/creating-prs/SKILL.md`, `.claude/skills/triaging-ci/SKILL.md` | Matched to `verify.yml`; the actionlint version is read from its workflow |
| Three skills were said to hold inline shell commands, and none does | `.claude/rules/harness.md` | Text corrected. The `PreSkillShellCommand` registration stays, for a skill that gets one later |
| `disallowedTools: Agent` was given as the only thing that stops subagents | `.claude/skills/harness-guidance/SKILL.md` | A `tools` list without `Agent` does the same |
| One typed error base class was required, and this repository has none | `.claude/agents/silent-failure-hunter.md` | Rules matched to the code |
| Releases were said to use a merge commit, and the merge queue squashes | `.claude/skills/release/SKILL.md`, `README.md` | Text corrected |

Decided, with no change here:

| Item | Decision |
| --- | --- |
| Opus 5.6 and Sonnet 5.6 are out, and four agents pin 5.5 | Keep the 5.5 pins for now. The 5.6 models need Claude Code 2.1.354 or later, and Opus 5.6 needs 30-day data retention unless the organization qualifies for an exception |
| `working-tracker-items` opens draft pull requests by default | Open. To be changed at its source in monte3l/.github (tracker: M3L-413) |
| `formatContextHeadroomSegment` in `statusline.mjs` multiplies `remaining_percentage` by the full window, but from 2.1.336 that percentage is of the auto-compact window | Open. To be fixed upstream in m3l-groundwork (tracker: M3L-414) |
| This repository is on groundwork 1.7.0 and 1.11.0 is out | Separate update (tracker: M3L-415) |
| Guards that match `Bash` do not cover the PowerShell tool, which is opt-in on macOS and Linux. The `Edit\|Write` guards without a `NotebookEdit` entry judge files a notebook cannot be | Left to the guard work already planned (tracker: M3L-410) |

Third sweep, 2026-11-29. Applied in the same run: the deprecated `subagentStatusLine` key and
`.claude/hooks/subagent-statusline.mjs` are gone, because Claude Code removed the setting (raw CHANGELOG, under 2.1.323;
a summary said 2.1.324). The `subagent-rows` mod under `.claude/skills/subagent-rows/` replaces it. `guard-shell-portability.mjs`
and `repair-core-bare.mjs` were installed from the groundwork packs, and the two writer agents `test-author` and
`code-implementer` were added without `permissionMode`, so they inherit the session mode (a session in `acceptEdits`,
`bypassPermissions` or `auto` still overrides the field).

Also applied in this run, each confirmed by the owner:

- **`PreSkillShellCommand`.** `guard-shell-portability.mjs` is registered on it (matcher `Bash|PowerShell`, `timeout: 30`, `onFailure: block`). A skill's inline shell commands bypass `PreToolUse`, and `creating-prs`, `writing-commits` and `release` were thought to use them (the fourth sweep found that none does). The event's input carries the command in `tool_input.command`, the same field the hook already reads (verified on the hooks page, which gives no example payload), and `test/harness-shell-portability.test.mjs` covers a payload of that shape. It needs Claude Code 2.1.332 or later: v2.1.331 and older show an "Unknown hook event" warning dialog. `guard-secret-writes.mjs` is not registered on this event.
- **Read denies.** `permissions.deny` gains `Read(**/.env)`, `Read(**/.env.*)`, `Read(**/secrets/**)` and the matching `Edit(...)` rules. The old `./` rules matched the working directory only, and a `Read` deny does not cover `NotebookEdit`, which needs an `Edit` deny. No tracked file matches the new globs. `.env.*` also matches `.env.example`, as the existing rule already did at the repository root.

Open from this sweep:

| Item | Where | Status |
| --- | --- | --- |
| The writers' write scope is stated in the prompt only, and `mcpServers: [context7]` resolving from a plugin-only context7 is undocumented | `.claude/agents/code-implementer.md`, `.claude/agents/test-author.md` | Open, informational. The docs are silent on plugin-provided servers, and no official guidance covers a tests-first writer or restricting a subagent's write paths (that needs a `PreToolUse` hook). Opus 5.5 at `medium` for `code-implementer` is a judgment call, not documented |
| `SessionStart` `startup\|resume` on `repair-core-bare.mjs` and the earlier `clear\|fork` gap | `.claude/settings.json` | The `clear\|fork` matcher gap stays deferred, as before |

Applied on 2026-11-27 (item 13, moved from deferred; ported from monte3l/.github#193): `guard-readonly-agent-bash.mjs` (PreToolUse, Bash) for the four reviewers that hold `Bash`, and a Bash mode in `guard-secret-writes.mjs`. **Both are best effort**: a shell cannot be policed completely from its text, so they decide by text and fail toward asking or blocking. The read-only guard passes silently only one simple command from a short list (no pipe, redirect, expansion, glob, wrapper or bundled option), with every path operand resolved by realpath and required strictly inside the git toplevel, and answers `ask` for everything else, `gh api` and `jq` included. The secret guard blocks a dotenv name (any case) in a write, a command it cannot read completely that could write, a target built by an expansion, and a token literal in a write; it does not follow substitutions, scripts or wrappers. Neither is a sandbox, which stays deferred. Verified against the docs: a tool event inside a subagent fires the configured hooks and the input carries `agent_type`, and frontmatter `hooks` are ignored for plugin subagents, so the guard is registered in `settings.json` and matches `agent_type` (pages: `code.claude.com/docs/en/hooks`, `code.claude.com/docs/en/sub-agents`). `test/harness-guard-bash.test.mjs` holds the allowed, asked and blocked tables.

Applied in the 2026-10-20 sweep: a `permissions.deny` block for secret reads and
the `$schema` key in `.claude/settings.json`; the five legacy
`@anthropic-plugin-directory` plugin keys moved to `@claude-plugins-official`,
and `claude-code-setup` enabled under that id; `verify-after-edit.sh` now runs in
this project or the linked worktree that holds the edited file, and skips any other repository; the `Explore` prompt no longer claims
a project agent skips `CLAUDE.md`.

Applied in the 2026-10-22 sweep, both confirmed by the owner: `"onFailure": "block"` on `block-generated.sh`, `guard-no-commonjs.mjs`, `release-guard.sh` and `guard-double-background.mjs` (`guard-secret-writes.mjs` already had it), so a crash, timeout or bad exit code in any of the five guards blocks the call. Each guard was run with a benign payload and exits 0, and `block-generated.sh` still exits 2 on a `tokens.css` write. `disable-model-invocation: true` on `creating-prs`, `finishing-work`, `writing-commits`, `reviewing-dependabot-prs` and `customize`, so they run only when typed as `/name` (`release` already had it).

Open, none of them blocking:

| Item | Where | Status |
| --- | --- | --- |
| SessionStart matcher omits `clear` and `fork`, so the handoff is not re-injected there | `.claude/settings.json` | Deferred by the owner on 2026-10-20 and not re-asked on 2026-10-22. A fresh `/clear` start is usually deliberate |
| `token-change-reviewer` and `brand-markdown-reviewer` pin no `model`, `effort` or `maxTurns` | `.claude/agents/` | Left as is by the owner. Cost follows the session, or `CLAUDE_CODE_SUBAGENT_MODEL` if it is ever set (it outranks the session model) |
| `skillOverrides` keys with an `anthropic-skills:` prefix are not documented as valid | `.claude/settings.local.json` | Unverified and personal. The file was absent when checked on 2026-10-22. Test with `/skills` if it returns |
| Project-scope `enabledPlugins` enables a plugin but installs nothing | `.claude/settings.json` | Each collaborator runs `claude plugin install <id> --scope project` once. Official-marketplace plugins auto-update by default, so plugin code changes on disk without review |
| `claude-code-setup` is no longer in `enabledPlugins` | `.claude/settings.json` | Removed outside the 2026-10-22 run, after the 2026-10-20 sweep enabled it. It matches the owner's "none" answer for that plugin, so it was left out |
| `Read` deny rules do not cover `NotebookEdit` and do not stop `grep -r` or subprocess reads | `.claude/settings.json` | Coverage note only. This repository has no notebooks |

Optional items worked through on 2026-10-22:

- **Applied.** `allowed-tools` on `watching-pr-checks` (`gh pr view`, `gh pr checks`, `gh run view`) and `triaging-ci` (`gh run list`, `gh run view`, `git rev-parse`), read-only commands only, so `gh pr merge` still prompts. `triaging-ci` step 1 now resolves the branch in its own command, because a `$(...)` inside `gh run list` would not match the pre-approved pattern. `effort: medium` on `Explore`.
- **Skipped `allowed-tools` on `triaging-scan-alerts`.** Its read and its dismissal are both `gh api`, and a prefix rule cannot tell them apart.
- **Closed `context: fork`.** A fork has no conversation history, which breaks the merge confirmation, the `/triaging-ci` handoff and the option choice at the end of both triage skills.
- **Closed `paths` on `add-token`.** The skill is needed when someone asks for a token change, before any `source/dtcg/` file is open, so `paths` would hide it at that point.
- **Closed `when_to_use`.** It is appended to `description` and counts toward the same 1,536-character cap, so it only moves text around.
- **Closed the `Explore` description trim.** The docs warn only above 15,000 tokens of combined agent descriptions, and the breadth vocabulary is guidance for the caller.
- **`effort: medium`, not `low`, for `Explore`.** The effort page's general table names `low` for subagents, but its Haiku 5.5 section overrides that: "In long agent prompts, the model is more likely to skip a search, stop early, or skip a check at `low`". `medium` is Haiku 5.5's default, and pinning it stops the session level from leaking in.

Resolved on 2026-10-22: the fail-open guards (all four now set `onFailure`), side-effecting skills that were model-invocable, and the `guard-secret-writes` note that `onFailure` needs Claude Code 2.1.295 or later (the sessions here run 2.1.304 or later, and older versions ignore the key and fail open).

## Facet state

| Facet | Last verified | Notes |
| --- | --- | --- |
| `models-tiering` | 2026-12-29 | The three pinned ids are still Active. Opus 5.6 and Sonnet 5.6 are new and not adopted yet (see Outstanding drift). `medium` is the documented default for Opus 5.5 and later in Claude Code. From the third sweep: `CLAUDE_CODE_SUBAGENT_EFFORT` (2.1.316) is new and is the lowest-priority effort source, so the pinned `effort` fields outrank it. Subagents on a different model use that model's saved effort (2.1.317). No official writer-role guidance: Sonnet 5.5 at `medium` fits the effort page, Opus 5.5 at `medium` for `code-implementer` is a judgment call. No file change |
| `cc-features-settings` | 2026-12-29 | No drift in `.claude/settings.json`. The `subagent-rows` mod matches the documented `AgentRow` render site, manifest and `modules` shape; the pages read do not list the row's field names. From the third sweep: `subagentStatusLine` removed and the Read deny rules widened (both applied above). The hooks page now lists 34 events. `permissions.blockWritesOutsideWorkingDirectories` (2.1.314) is opt-in and not recommended by Anthropic |
| `agent-subagent-design` | 2026-12-29 | Drift in `Explore`, fixed above. The docs now say that `claude --debug` logs an unknown frontmatter field (2.1.296 or later). An omitted `permissionMode` inherits the session mode. The Bash read-only gap stays covered by `guard-readonly-agent-bash.mjs` |
| `skills-context-engineering` | 2026-12-29 | No drift in frontmatter. `CLAUDE.md` is 104 lines, under the 200 the docs suggest. All 12 skill bodies are under 500 lines (maximum 330, `customize`) and the longest description, `customize`, is about 940 characters. `PreSkillShellCommand` (2.1.332) is new. The `subagent-rows` mod loads as `subagent-rows@skills-dir` after the trust dialog and `claude plugin validate` passes |
| `hooks-lifecycle` | 2026-12-29 | No drift in the registered hooks. The page now lists 35 events (`Interrupt` is new in 2.1.335). Exit 2 with stderr is still the block path, and `if: "Bash(git *)"` is current. `PreToolUse` does not fire for a skill's inline shell commands (handled by the `PreSkillShellCommand` registration, applied in the third sweep). Compaction-hook `agent_type` support is version-unconfirmed (2.1.321 or 2.1.324) |

## Claims by facet

### models-tiering

- `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` are current, pinned snapshots, none deprecated. The retirement column reads "not sooner than", a floor and not a fixed date. Sources: https://platform.claude.com/docs/en/about-claude/models/overview and https://platform.claude.com/docs/en/about-claude/model-deprecations (retrieved 2026-10-22).
- The subagent `effort` field accepts `low`, `medium`, `high`, `xhigh` and `max`, and the available levels depend on the model. `CLAUDE_CODE_EFFORT_LEVEL` overrides the field, and a per-invocation `effort` parameter overrides it too (Claude Code 2.1.292 or later). Sources: https://code.claude.com/docs/en/sub-agents and https://platform.claude.com/docs/en/build-with-claude/effort (retrieved 2026-10-22).
- A full model id pins one version, and an alias (`sonnet`, `opus`, `haiku`, `fable`, `default`, plus `[1m]` variants) floats. An omitted subagent `model` resolves in this order: per-invocation parameter, frontmatter, `CLAUDE_CODE_SUBAGENT_MODEL`, main model. Sources: https://code.claude.com/docs/en/model-config and https://code.claude.com/docs/en/sub-agents (retrieved 2026-10-22).
- Anthropic gives no per-role effort or model rule for read-only reviewers. The effort page names `low` for subagents and the model-choice page names Haiku 5.5 for subagent tasks. Coverage gap.

### cc-features-settings

- The built-in marketplace is `claude-plugins-official`, and `anthropic-plugin-directory` is not a documented id. A project-scope `enabledPlugins` entry enables a plugin but does not install it, and every collaborator installs with `claude plugin install <name>@<marketplace> --scope project`. Official-marketplace plugins auto-update by default. Sources: https://code.claude.com/docs/en/plugins/security, https://code.claude.com/docs/en/plugins/loading and https://code.claude.com/docs/en/plugins/install (retrieved 2026-10-22).
- Secrets belong behind `Read` deny rules such as `Read(./.env)`. `Write(...)`, `NotebookEdit` and `Glob` path rules are accepted but never consulted, and a `Read` deny also blocks `Edit` and `Write` on the same path. Source: https://code.claude.com/docs/en/permissions (retrieved 2026-10-22).
- `statusLine` is `{type, command, padding?, refreshInterval?}` and `subagentStatusLine` (removed since, see the third sweep) was `{type, command}`. Both stayed blank until the workspace trust dialog is accepted. Source: https://code.claude.com/docs/en/statusline (retrieved 2026-10-22).
- Settings precedence, highest first: managed, `--settings`, `settings.local.json`, `settings.json`, user. A `deny` from any scope beats an `allow` from any scope. Sources: https://code.claude.com/docs/en/settings and https://code.claude.com/docs/en/permissions (retrieved 2026-10-22).
- Claude Code 2.1.305 to 2.1.308 add `sandbox.allowNestedUserNamespaces`, change `allowedMcpServers` filtering and the `axScreenReader` scope, and add the `claude_code.safety_event` OpenTelemetry event. This repository sets none of those keys. Source: https://code.claude.com/docs/en/changelog (retrieved 2026-10-22).
- The hooks page lists 33 events. This repository registers `PreToolUse`, `PostToolUse`, `PreCompact` and `SessionStart`. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- CI coverage, read but not applied: `anthropics/claude-code-action@v1` supports an `@claude` mention workflow, an automated review, and scheduled runs, authenticated by `ANTHROPIC_API_KEY`, `CLAUDE_CODE_OAUTH_TOKEN` or workload identity federation. Code Review is also a managed product, generally available since 2026-10-15 for Team and Enterprise. The `claude-github` pack covers the workflows and the owner declined it. Sources: https://code.claude.com/docs/en/github-actions and https://code.claude.com/docs/en/code-review (retrieved 2026-10-22).

### agent-subagent-design

- Valid agent frontmatter fields include `name`, `description`, `tools`, `disallowedTools`, `model`, `effort`, `maxTurns`, `color`, `skills`, `mcpServers`, `hooks`, `permissionMode`, `memory`, `background`, `isolation`, `initialPrompt`, `omitClaudeMd` and `autoCompactWindow`. Unknown fields are ignored. The earlier claim that `claude --debug` reports them was not confirmed on 2026-11-29. Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-10-22).
- A project agent named `Explore` overrides the built-in and keeps its own `model`. Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-10-22).
- `tools` is an allowlist, and `disallowedTools` is applied before it. Bash in a read-only agent appears in the docs' examples but is not called a recommended practice. Command-level control needs `permissions.deny` or a frontmatter `PreToolUse` hook, and a specifier in `disallowedTools` removes the whole Bash tool. Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-10-22).
- The platform's Code Review pairs finder agents with a verification pass (Find, Verify, Rank, Post) and takes `REVIEW.md` and `CLAUDE.md` from the base branch. Source: https://code.claude.com/docs/en/code-review (retrieved 2026-10-22).

### skills-context-engineering

- `description` is capped at 1,024 characters by the skills spec, and Claude Code truncates the combined `description` and `when_to_use` at 1,536. The listing budget is 1% of the context window by default, and `skillListingBudgetFraction`, `SLASH_COMMAND_TOOL_CHAR_BUDGET` and `skillListingMaxDescChars` change it. Sources: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices and https://code.claude.com/docs/en/skills (retrieved 2026-10-22).
- Keep `SKILL.md` under 500 lines and move detail into files linked one level deep. Source: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices (retrieved 2026-10-22).
- `disable-model-invocation: true` stops Claude from loading a skill automatically, keeps it out of subagent preloads and scheduled tasks, and leaves it available as `/name`. The docs do not call it a side-effect rule. Documented fields this repository does not use yet: `when_to_use`, `context: fork`, `paths`, `model`, `effort`, `hooks`, `shell`, `arguments`. Source: https://code.claude.com/docs/en/skills (retrieved 2026-10-22).
- `allowed-tools` pre-approves the listed tools for the turn that invokes the skill and clears on the next message. It does not restrict which tools are callable, and `permissions` still govern the rest. Workspace trust does not gate it. `context: fork` starts a subagent that does not see the conversation, and `paths` limits automatic loading to matching files. Source: https://code.claude.com/docs/en/skills (retrieved 2026-10-22).

### hooks-lifecycle

- `timeout` is in seconds, default 600 for command, `http` and `mcp_tool` hooks, and the docs state no maximum. `onFailure` is `continue` or `block`, needs 2.1.295 or later, and blocks on a start failure, a timeout, an exit code other than 0 or 2, or invalid output. It has no effect on `Stop`, `SubagentStop`, `TaskCompleted`, `TeammateIdle` or async hooks. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- Exit 2 blocks on PreToolUse, shows stderr to Claude on PostToolUse, and shows it to the user only on SessionStart. Any other non-zero code is a non-blocking error unless the hook sets `onFailure: "block"`. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- A matcher of letters, digits, `_`, `-`, spaces, `,` and `|` is an exact-name list, so `Edit|Write` and `Write|Edit` are equal. A `Bash` matcher tests the tool name, and command text is matched only by the `if` field. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- `CLAUDE_PROJECT_DIR` stays at the original checkout inside a linked worktree, while the payload `cwd` follows the worktree. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- SessionStart matchers are `startup`, `resume`, `clear`, `compact` and `fork`. Confirmed on 2026-11-30 against the page's raw "Matcher patterns" table, whose row reads `| SessionStart | how the session started | startup, resume, clear, compact, fork |`. The same table gives `PreSkillShellCommand` the matchers `Bash` and `PowerShell`. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-11-30).
- `PreCompact` matchers are `manual` and `auto`, its input holds `trigger` and `custom_instructions`, and exit 2 or `"decision": "block"` blocks compaction. `PostCompact` has `trigger` and `compact_summary` and no decision control. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).
- Interactive sessions hold back hooks from every settings file until the workspace trust dialog is accepted, while `claude -p` and SDK sessions treat the folder as trusted. Source: https://code.claude.com/docs/en/hooks (retrieved 2026-10-22).

## Third-sweep claims (2026-11-29)

- Claude Code removed the `subagentStatusLine` setting, and custom subagent rows now come from a mod. Source: https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md (retrieved 2026-11-29).
- A project `enabledPlugins` entry for a plugin from an external source is fetched only when user settings, an untracked `.claude/settings.local.json`, `--settings` or managed settings set it to `true`. `extraKnownMarketplaces` declares which marketplaces exist, and a project-level entry applies only after each teammate trusts the folder. Third-party marketplaces do not auto-update unless `"autoUpdate": true`. Sources: https://code.claude.com/docs/en/plugins/loading and https://code.claude.com/docs/en/plugins/install (retrieved 2026-11-29).
- A `Read(./.env)` rule matches the working directory only, `Read(**/.env)` matches at any depth, a `Read` deny also blocks `Edit` and `Write` on the same path, and `NotebookEdit` needs an `Edit` deny. Source: https://code.claude.com/docs/en/permissions (retrieved 2026-11-29).
- An omitted subagent `permissionMode` inherits the session mode. `CLAUDE_CODE_SUBAGENT_EFFORT` applies only when no field, parameter or `CLAUDE_CODE_EFFORT_LEVEL` names an effort. Sources: https://code.claude.com/docs/en/sub-agents and https://code.claude.com/docs/en/model-config (retrieved 2026-11-29).
- The hooks page lists 34 events. `PreSkillShellCommand` (2.1.332) can refuse a skill's inline shell commands, which `PreToolUse` never sees. Exit 2 with stderr is still the documented block path, and a top-level `"decision": "block"` on exit 0 now holds in more cases (2.1.326). Source: https://code.claude.com/docs/en/hooks (retrieved 2026-11-29).
- A project skill folder holding `.claude-plugin/plugin.json` loads as `<name>@skills-dir` after the workspace trust dialog, and a `defaultEnabled` manifest value applies unless settings override it. Source: https://code.claude.com/docs/en/plugins/loading (retrieved 2026-11-29).

## Gap-closure claims (2026-11-30)

Closes three coverage gaps from the third sweep. Nothing here changes `.claude/`.

- CHANGELOG 2.1.309 to 2.1.314, read from raw text and recorded here in paraphrase. 2.1.309 to 2.1.312 and 2.1.314 mention no `SessionStart` change. 2.1.314 cuts a `PreCompact` hook's output at 10,000 characters, which `write-compact-handoff.mjs` should stay under. 2.1.314 adds `permissions.blockWritesOutsideWorkingDirectories`, which this repository does not set. 2.1.312 lets a subagent's `autoCompactWindow` lower, never raise, the session's window, and makes a hook `timeout` under 1 second count as 1. 2.1.309 and 2.1.311 fix Bash permission checks, including an `Edit(path)` deny that missed a Bash redirect. Source: https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md (retrieved 2026-11-30).
- The sub-agents page was read to its end. A plugin subagent ignores `hooks`, `mcpServers` and `permissionMode`. A project agent's frontmatter hooks and inline `mcpServers` load only after the folder is trusted. Nested subagents run up to three layers deep by default (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`), and 20 run at once by default (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`). Fork mode is on by default from 2.1.302. Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-11-30).

## Fourth-sweep claims (2026-12-29)

All retrieved 2026-12-29. Where one differs from an older claim above, this one is current.

- Opus 5.6 and Sonnet 5.6 need Claude Code 2.1.354 or later. Opus 5.5 retires no sooner than 2027-09-22, Sonnet 5.5 no sooner than 2027-09-28, and Haiku 5.5 no sooner than 2027-10-07. Sources: https://code.claude.com/docs/en/model-config and https://platform.claude.com/docs/en/about-claude/model-deprecations.
- Opus 5.6 is a Covered Model: it needs 30-day data retention unless the organization qualifies to use it with zero data retention. Source: https://platform.claude.com/docs/en/manage-claude/api-and-data-retention.
- On macOS, Linux and WSL, Grep and Glob are absent by default. A subagent gets them when its `tools` field lists either one and leaves out `Bash`. The PowerShell tool is opt-in on those platforms, and a hook that inspects shell commands should match `Bash|PowerShell`. Sources: https://code.claude.com/docs/en/tools-reference and https://code.claude.com/docs/en/hooks.
- A custom subagent loads `CLAUDE.md`, and the built-in Explore and Plan agents skip it. `omitClaudeMd: true` (2.1.271) skips the user, project and local files, while managed policy files still load. An agent whose `tools` list omits `Agent` cannot start subagents. From 2.1.349, 64 subagents run at once by default, or 32 on a machine with 4 GB of memory or less. Source: https://code.claude.com/docs/en/sub-agents.
- A skill runs a shell command inline only from `` !`cmd` `` or a fenced block opened with three backticks and `!`. The page now recommends `disable-model-invocation: true` for workflows with side effects. After a compaction, Claude Code keeps the first 5,000 tokens of each skill, within 25,000 for all. Source: https://code.claude.com/docs/en/skills.
- From 2.1.336, the status line's `used_percentage` is a share of the auto-compact window, not of `context_window_size`. Source: https://code.claude.com/docs/en/statusline.
- From 2.1.349, startup does not download an uninstalled plugin that only the project enables when the project also sets custom environment variables, as this one does. Each contributor still runs `claude plugin install`. Source: https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md.

## Coverage gaps

- Fourth sweep: `/doctor prompt-audit` is interactive and was not run; the two blueprint pages in monte3l/.github were applied by reading. The Anthropic news, engineering and blog index pages and the settings reference were not read.
- The CHANGELOG was read for 2.1.295 to 2.1.314 and 2.1.316 to 2.1.332. Several 2.1.316 to 2.1.332 items came from a summarizing fetch (the compaction-hook `agent_type` fix is 2.1.321 or 2.1.324, unconfirmed).
- The settings reference was truncated before the `extraKnownMarketplaces` schema and the `sandbox` page, and the permissions reference was not read in full. The Code Review general-availability date has no source on its page.
- `https://claude.com/resources/articles/skills-over-mcp-tasks-and-more` (2026-11-24) was not fetched.
- The hooks guide and the settings reference were read in parts (roughly the first 100,000 and 200,000 characters). The hooks page's SessionStart section itself (as opposed to its matcher table) was still not read as raw text.
- `https://www.anthropic.com/news` was fetched on 2026-10-22 and holds no model release or deprecation after 2026-10-20. `https://www.anthropic.com/engineering` and `https://claude.com/blog` returned an index with no subagent or code-review post.
- "How the Claude Code team does code review" is published on `claude.dev`, which is not on the allowlist, so it was not read and nothing is cited from it. One sweep agent fetched that page before checking the allowlist, and its content was discarded.
- The Claude Code GitHub Action and CI wiring were read this time, but only as coverage notes. The repository does not install the action.
