# CLAUDE.md

<!-- The sections follow blueprint/claude-md-reference.md in monte3l/.github, which says when each one earns its lines. Claude Code strips these comments, so they cost no context. -->

`m3l-design` is the monte3l design system: design tokens, plain HTML and CSS components, fonts, a brand pack and a docs kit that other monte3l repositories copy in at a pinned version. The repository root has the same layout as a consumer's `design/` directory, so a release is `source/`, `tokens.css` and `SHA256SUMS`, copied as-is by `bin/sync-design.sh`. This file calls those three the payload.

`README.md` covers adoption, versioning and the release steps. `source/brand-book.md` explains why things look the way they do.

## Environment setup

Node 26 (`.node-version`). There is no `package.json` at the root, and nothing to install to use, sync or test the system. Only the linter and the fuzz tests have dependencies, each with its own lockfile:

```bash
npm ci --ignore-scripts --prefix tools/lint   # Biome
npm ci --ignore-scripts --prefix tools/fuzz   # fast-check
```

The full check also needs `shellcheck`, `jq` and `reuse` 4 or later. Only a rebuild of the brand rasters needs headless Chrome.

## Commands

No single command runs everything. These make up the full check, in the order CI runs them, and all of them must pass:

| Command | What it checks |
| --- | --- |
| `node bin/build-design-tokens.mjs --check` | `tokens.css` and `SHA256SUMS` are current |
| `sha256sum -c --quiet SHA256SUMS` | The payload hashes (`shasum -a 256 -c` on macOS) |
| `node bin/check.mjs` | This repository's docs: links and anchors in every Markdown file, no italics, no open fence, at most two alerts in a row, `SHA256SUMS`, and the parity modules in its `PARITY` list (`bin/doc-parity.mjs`) |
| `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=80` | All the tests, failing below 80% of lines or branches. They include `--check` of the brand pack and the icons |
| `bash -n bin/*.sh && shellcheck bin/*.sh` | The shell scripts |
| `tools/lint/node_modules/.bin/biome lint --error-on-warnings .` | The JavaScript in `bin/`, `test/`, `source/` and `tools/fuzz/`. Biome is a linter only here: `biome.json` turns its formatter off |
| `node --test tools/fuzz/properties.js` | Property-based fuzz tests over commit-message parsing and the Markdown renderer |
| `find source artifact -name '*.json' -print0 \| xargs -0 -n1 jq empty` | Every JSON file under `source/` and `artifact/` parses |
| `EVENT_NAME=pull_request BASE_SHA=<sha> HEAD_SHA=<sha> node bin/check-payload-commits.mjs` | The commit types match the files changed (see [Git workflow](#git-workflow)) |
| `reuse lint` | REUSE licensing. CI runs it from `reuse.yml` |

While you work:

| Command | What it does |
| --- | --- |
| `node --test test/contrast.test.mjs` | Run one test file |
| `node --test --test-name-pattern="shadow"` | Run the tests whose name matches |
| `node bin/build-design-tokens.mjs` | Regenerate `tokens.css` and `SHA256SUMS`. Run it after any change under `source/`, and after the two builds below |
| `node bin/build-icons.mjs` | Regenerate the icon set in `source/icons/` (one SVG per glyph, `icons.json` and the `m3l-icons.woff` font) from `bin/lib/icon-geometry.mjs`. `--check` fails if an icon file is stale, missing or not in the set |
| `node bin/build-brand.mjs` | Regenerate the brand pack in `source/brand/`, the two personal avatars in `avatars/` (outside the payload) and `bin/brand-rasters.sha256`: SVGs from `bin/lib/brand-geometry.mjs`, PNGs and the ICO through headless Chrome (`CHROME` overrides the path). Do not run it just to look: the PNG bytes change, which changes `SHA256SUMS` and the payload |
| `node bin/build-brand.mjs --check` | Fail if an SVG or the manifest is stale, a raster is missing, or the rasters' inputs no longer match `bin/brand-rasters.sha256`. It needs no Chrome |
| `node bin/build-brand.mjs --social <dir>` | Render one 1280x640 card per repository into `<dir>`, outside the repo, for upload in each repository's settings |
| `bin/sync-design.sh --dry-run --from <ref> <tag> <consumer-dir>` | Rehearse a consumer sync from a local ref before the tag exists (`/release` does this) |

The `verify` check passes only when every lane of `.github/workflows/verify.yml` does. Besides the commands above, that is a `dco` lane for sign-offs, and `node-lts-1` and `node-lts-2`, which repeat the generated-file, docs and test checks on Node 24 and 22. `commit-lint.yml` checks the commit messages and the pull request title, and actionlint and zizmor run from `workflow-lint.yml` when a workflow changes.

## Conventions

- **`tokens.css` and `SHA256SUMS` are generated.** Never edit them by hand. `SHA256SUMS` hashes every file under `source/`, docs and fonts included, so a change to any `source/` file (a component README, `brand-book.md`) needs a rebuild and a commit of the new `SHA256SUMS`.
- **Credit files are duplicated on purpose.** `source/LICENSE` and `source/AUTHORS.md` must equal the root `LICENSE` and `AUTHORS.md`, and a test enforces it. Edit both copies together.
- **SPDX.** Every script, test and the resolver carries an inline SPDX header. Files without comment syntax are covered by `REUSE.toml`, where the last matching table wins. The fonts and `source/licenses/` are OFL-1.1, not MIT.
- **Version lines.** Release-please bumps the `Version:` line in `README.md` and the `Version adopted` line in `design/README.md` through an `x-release-please-version` comment. Never edit either by hand, and keep the comment on its line.
- **Markdown** follows the system itself: bold and no italics, GitHub alerts matched to severity, plain sentences, tables for tabular data.

## Testing

- Tests use `node:test` and `node:assert/strict`, and need no install and no network.
- New behaviour has a test, and a bug fix has a test that fails on the old code. Coverage counts only the JavaScript a test loads, so a new script needs a test that loads it.
- Coverage does not measure the shell scripts. `test/scripts.test.mjs` tests their behaviour instead.
- The sandbox rules in `.claude/rules/sandbox-tests.md` apply. The template sync keeps that file current, so change it in `monte3l/.github`, not here.

## Git workflow

- **Commits**: Conventional Commits, `git commit -s` for the DCO sign-off, and a GPG or SSH signature. Use `writing-commits` rather than hand-writing the trailers. The pull request title follows the same format, because a squash merge turns it into the commit message release-please reads.
- Work in a worktree off a freshly fetched `origin/main`. A hook blocks edits and commits in the main checkout.
- **A payload change is released, so its commit type is its semver bump:**

| Type | For |
| --- | --- |
| `feat!` or `fix!`, with a `BREAKING CHANGE:` footer naming it | Removing or renaming a token, class or file |
| `feat` | Adding one, or changing a value that still passes AA |
| `fix` | A docs or generator change inside the payload, a Biome finding in `source/` included. `docs:` and `chore:` are never released, so they would not ship it |
| `docs`, `chore`, `ci`, `test` | Everything outside the payload. A `feat` or `fix` there would release an unchanged payload |

- The `payload-commits` lane fails a pull request that breaks this table, but it cannot tell a `feat` that should be a `fix`, so choose the type from the table. The token-specific part of this rule is in `.claude/rules/tokens.md`.
- A new top-level directory outside the payload goes under `exclude-paths` in `release-please-config.json`, and a test fails if it is missing. Release-please cannot exclude a root file such as `README.md`, so for those only the `payload-commits` lane stops a `feat` or `fix`.
- **Releases are immutable, and a published tag can never be reused.** They are automatic: the `Release` workflow opens a release pull request, and merging it publishes. Never merge it or publish a release without being asked. `/release` reviews that pull request and rehearses the consumer syncs.

## Decisions

- **Line endings are never normalised** (`.gitattributes`: `* -text`), because `SHA256SUMS` covers raw bytes.
- **The docs kit stays in `source/docs-kit/`** because consumers still sync it, but this repository publishes no docs site and does not build one with it.
- **This repository adopts itself at the source tier** (`design/README.md`: `Version adopted` plus `Tier: source`). The docs kit accepts that tier only here, where `designDir` is `.`.
- **`tools/fuzz/properties.js` is `.js`, not `.mjs`**, because OpenSSF Scorecard's Fuzzing check only looks for a `fast-check` import in `.js` files. Its name keeps it out of the root `node --test`, which runs with nothing installed.
- **`artifact/`** holds the preview pages for the claude.ai design-system artifact. It is not part of the payload and is not hashed.

## Definition of done

- Every command of the full check passes, and so does `verify` on the pull request. A syntax-only check does not count. If a check cannot run, say which one and why.
- A payload change has its rebuilt `tokens.css` and `SHA256SUMS` in the same pull request.

## Gotchas

<!-- Add a line here each time Claude gets something wrong twice: what it did, what is true. Remove it when it is fixed. -->

- In the Claude Code sandbox `npm ci` fails with `EROFS`, because npm's cache is read-only there. Add `--cache "$TMPDIR/npm-cache"` to the command.
- `reuse` before 4.0 does not read `REUSE.toml`, so `reuse lint` reports about half the files as unlicensed. Check `reuse --version` before you believe it, and read the `REUSE` workflow in CI instead.
- `.claude/hooks/guard-secret-writes.mjs` blocks a Bash command it cannot tokenise when the command also names a writer such as `sed` or `tee`. Use literal paths and simple quoting, or the Read, Edit and Write tools. It also blocks the JSON check above, because it reads the folder name in `find source` as the shell's `source` builtin. Leave that one to the `Checks` lane in CI, or ask the person at the terminal to run it.
- `enabledPlugins` in `.claude/settings.json` turns plugins on but installs nothing. Each contributor runs `claude plugin install <name>@claude-plugins-official --scope project` once per clone. The `m3l-*` plugins from the `monte3l` marketplace stay out of `.claude/settings.json`: each contributor who wants one runs `claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted `.claude/settings.local.json` for that clone only.
