# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`m3l-design`, the monte3l design system. The repository root has the same layout as a consumer's `design/` directory: a release is `source/`, `tokens.css` and `SHA256SUMS`, copied as-is by `bin/sync-design.sh`. `README.md` covers adoption, versioning and the release steps. `source/brand-book.md` explains why things look the way they do.

## Commands

Node 26 (`.node-version`), also run on Node 24 and 22 by the `node-lts-1` and `node-lts-2` lanes of `verify.yml`, no `package.json` at the root. Nothing to install to use or sync the system, and the linter installs from `tools/lint` with `npm ci --ignore-scripts`.

| Command | What it does |
| --- | --- |
| `node bin/build-design-tokens.mjs` | Regenerate `tokens.css` and `SHA256SUMS` |
| `node bin/build-design-tokens.mjs --check` | Fail if either is stale. CI runs this |
| `node bin/build-brand.mjs` | Regenerate the brand pack in `source/brand/` and the two personal avatars in `avatars/` (outside the payload): SVGs from `bin/lib/brand-geometry.mjs`, PNGs and the ICO through headless Chrome (`CHROME` overrides the path), and `bin/brand-rasters.sha256`. Never run it just to look: the PNG bytes change, which changes `SHA256SUMS` and the payload |
| `node bin/build-brand.mjs --check` | Fail if an SVG or the manifest is stale, a raster is missing, or the rasters' inputs no longer match `bin/brand-rasters.sha256`. CI runs it through `node --test` |
| `node bin/build-brand.mjs --social <dir>` | Render one 1280x640 card per repository into `<dir>`, outside the repo, for upload in each repository's settings |
| `node bin/build-icons.mjs` | Regenerate the icon set in `source/icons/` (one SVG per glyph, `icons.json` and the `m3l-icons.woff` font) from `bin/lib/icon-geometry.mjs`. Then run `node bin/build-design-tokens.mjs`, because `SHA256SUMS` covers `source/` |
| `node bin/build-icons.mjs --check` | Fail if an icon file is stale, missing or not in the set. CI runs it through `node --test` |
| `node --test` | Resolver parity tests, credit-file checks and the docs kit tests |
| `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=80` | What the `Checks` lane runs: the same tests, failing below 80% of lines or branches. Coverage was about 85% of lines and 87% of branches when the gate was added. It counts JavaScript only, so the shell scripts are covered by `test/scripts.test.mjs` behavior tests and not by line coverage |
| `tools/lint/node_modules/.bin/biome lint .` | Lint all the JavaScript with the version pinned in `tools/lint` (run `npm ci --ignore-scripts --prefix tools/lint` first). CI runs this with `--error-on-warnings`. Biome is a linter only here: `biome.json` turns its formatter off. A finding in `source/` is a payload change, so it ships as a `fix` |
| `npm ci --ignore-scripts --prefix tools/fuzz`, then `node --test tools/fuzz/properties.js` | The property-based fuzz tests with fast-check, over commit-message parsing and the Markdown renderer. CI runs this in the `Checks` lane. The file is `.js`, not `.mjs`, because OpenSSF Scorecard's Fuzzing check only looks for a `fast-check` import in `.js` files, and its name keeps it out of the root `node --test` |
| `node source/docs-kit/build.mjs --check` | Build this repository's docs site and gate it: links, page coverage, `SHA256SUMS`, local CSS, parity with the payload. CI runs this |
| `node source/docs-kit/build.mjs --out _site` | Write the docs site |
| `node source/docs-kit/check-live.mjs --site _site` | Fetch every page and asset from design.monte3l.com and fail unless each matches `_site` byte for byte, headers included. `--metadata` compares the manifest with the GitHub repository's settings |
| `bin/sync-design.sh --dry-run --from <ref> <tag> <consumer-dir>` | Rehearse a consumer sync from a local ref before the tag exists (`/release` does this) |
| `node --test --test-name-pattern="shadow"` | Run one test |
| `EVENT_NAME=pull_request BASE_SHA=<sha> HEAD_SHA=<sha> node bin/check-payload-commits.mjs` | What the `payload-commits` lane runs: fails if the range changes `source/`, `tokens.css` or `SHA256SUMS` without a `feat` or `fix` commit, deletes or renames a payload file without a breaking one, or has a `feat` or `fix` commit that changes no payload file |
| `sha256sum -c --quiet SHA256SUMS` | Check the payload hashes (`shasum -a 256 -c` on macOS) |
| `bash -n bin/*.sh && shellcheck bin/*.sh` | Lint the shell scripts |
| `reuse lint` | REUSE licensing check (CI runs it from `reuse.yml` with `fsfe/reuse-action`) |

CI (`.github/workflows/verify.yml`) also runs `jq empty` on every JSON file under `source/` and `artifact/`, and a `dco` lane for sign-offs. `commit-lint.yml` also checks the pull request title, because a squash merge turns it into the commit message release-please reads. `docs.yml` deploys the site to Cloudflare on every push to `main`, then runs `check-live.mjs` against it, and `docs-live.yml` repeats that check once a day to catch drift without a deploy. actionlint and zizmor run from `workflow-lint.yml` when a workflow changes.

## How the pieces fit

- **`tokens.css` and `SHA256SUMS` are generated.** Never edit them by hand. `SHA256SUMS` hashes every file under `source/`, docs and fonts included, so a change to any `source/` file (a component README, `brand-book.md`) needs a rebuild and a commit of the new `SHA256SUMS`.
- **Credit files are duplicated on purpose.** `source/LICENSE` and `source/AUTHORS.md` must equal the root `LICENSE` and `AUTHORS.md`, and a test enforces it. Edit both copies together.
- **Line endings are never normalised** (`.gitattributes`: `* -text`), because `SHA256SUMS` covers raw bytes.
- **A new `.md` file must be added to `pages` or `exclude` in `docs.config.mjs`.** The docs kit and site notes are in `.claude/rules/docs-kit.md`.
- **`artifact/`** holds the preview pages for the claude.ai design-system artifact. It is not part of the release payload and is not hashed.

## Conventions

- Every script, test and the resolver carries an inline SPDX header. Files without comment syntax are covered by `REUSE.toml`, where the last matching table wins. The fonts and `source/licenses/` are OFL-1.1, not MIT.
- **A payload change is released, so its commit type is its semver bump.** Removing or renaming a token, class or file is `feat!` (or `fix!`) with a `BREAKING CHANGE:` footer naming it. Adding one, or changing a value that still passes AA, is `feat`. A docs or generator change inside the payload (`source/`, `tokens.css`) is `fix`, because `docs:` and `chore:` are never released. The `payload-commits` lane in CI fails a pull request that changes the payload without a `feat` or `fix` commit, because `chore:` and `docs:` are never released, and the other way round, a `feat` or `fix` that changes no payload file, because it would release an unchanged payload. It cannot tell a `feat` that should be a `fix`, so choose the type from the Versions table. `release-please-config.json` lists the directories outside the payload under `exclude-paths` (a test fails if a new top-level directory is missing from it); release-please cannot exclude a root file such as `README.md`, which is why the lane has the second rule. The token-specific part of this rule is in `.claude/rules/tokens.md`.
- Releases are immutable, and a published tag can never be reused. They are automatic: the `Release` workflow opens a release pull request, and merging it publishes. Never merge it or publish a release without being asked. `/release` reviews that pull request and rehearses the consumer syncs.
- This repository adopts itself at the source tier (`design/README.md`: `Version adopted` plus `Tier: source`). The docs kit accepts that tier only here, where `designDir` is `.`. Release-please bumps that line and the README's `Version:` line through an `x-release-please-version` comment. Never edit either by hand, and keep the comment on its line.
- **Commits**: Conventional Commits, `git commit -s` for the DCO sign-off, and a GPG or SSH signature. Use `writing-commits` rather than hand-writing the trailers.
- **Plugins**: `enabledPlugins` in `.claude/settings.json` turns plugins on but installs nothing. Each contributor runs `claude plugin install <name>@claude-plugins-official --scope project` once per clone. The `m3l-*` plugins from the `monte3l` marketplace stay out of `.claude/settings.json`: each contributor who wants one runs `claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted `.claude/settings.local.json` for that clone only.

## Path-scoped rules

These files in `.claude/rules/` load only when Claude reads or edits a file their `paths` match. Read the one that fits before working in its area.

| Rule | Loads for | What it holds |
| --- | --- | --- |
| `.claude/rules/harness.md` | `.claude/**` | The hook table, the agents and skills, and how to add a hook |
| `.claude/rules/tokens.md` | `source/dtcg/**`, `source/tokens.json`, the resolver, `bin/build-design-tokens.mjs` | Where tokens live, the test oracle, the resolver's public API, the fixed type styles, the token commit rule and `/add-token` |
| `.claude/rules/docs-kit.md` | `source/docs-kit/**`, `source/components/**`, `docs.config.mjs`, `scripts/**`, `artifact/**` | The docs kit's public API and this repository's site build and gates |
| `.claude/rules/tests.md` | `test/**`, `tools/fuzz/**`, `bin/*.sh`, `source/docs-kit/check-live.mjs` | How this repository meets the three sandbox rules, which live in the synced `.claude/rules/sandbox-tests.md` |
