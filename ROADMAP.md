---
reviewed: 2026-11-30
---

# Roadmap

What this project intends to do, and not do, over roughly the next year. It lists what is still ahead. What has shipped is in the git history and [`CHANGELOG.md`](CHANGELOG.md). Work that can be closed is a GitHub issue, linked from here. What stays true until something changes is written here, so it survives outside any one tool. The rule for which goes where is the org's [tracking policy](https://github.com/monte3l/.github/blob/main/blueprint/tracking.md).

## Now

- Keep every consumer on the current release. When this project publishes one, `design-resync.yml` in `monte3l/.github` opens a re-sync pull request in each repository that vendors the system, and a person reads the notes and the checks before merging it. (ongoing: true)
- Hold the quality gates: the generated files are current, the payload matches `SHA256SUMS`, the docs site builds with every link resolving and the docs matching the payload, the tests pass with at least 80% coverage of the JavaScript, and every required check on `main` is green. (ongoing: true)

## Next 12 months

- **Roles that [m3l-themes](https://github.com/monte3l/m3l-themes) needs, none yet committed.** There is no date, and no issue until someone takes one on. Without them, the matching m3l-themes work waits or maps colours itself.
  - **Syntax colour roles.** A role group for code, which the VS Code theme's TextMate scopes and semantic tokens need ([m3l-themes#11](https://github.com/monte3l/m3l-themes/issues/11)). The CodeBlock docs say syntax tokens are out of v1 scope. (tracker: M3L-6)
  - **An ANSI palette.** Cyan and magenta scales, or an ANSI token group, for a 16-colour terminal palette. The terminal ports wait on it.
  - **An icon glyph set.** The grid, the generator, the status glyphs and the base file and folder glyphs are in `source/icons/`. File kinds and the workbench glyphs a product icon theme replaces are still to come, and a product icon theme also needs the glyphs as an icon font. (tracker: M3L-212)
- Nothing else is planned. The OpenSSF Silver badge and Baseline level 3 are reached, and the criteria and their answers stay in [`.bestpractices.json`](.bestpractices.json), to be kept true as the repository changes. Gold needs the second owner to author changes and a significant contributor from outside the organization, which [`GOVERNANCE.md`](GOVERNANCE.md#gold-level-criteria-this-project-does-not-meet) describes. The organization stays at two members, so Gold is not planned.

## Known limits

- **One person authors changes.** The second owner approves every change today and has merged release pull requests alone. What is missing is a second person who also authors changes. There is no committed date. See [`GOVERNANCE.md`](GOVERNANCE.md#gold-level-criteria-this-project-does-not-meet). (tracker: M3L-109)
- **Scorecard's `Maintained` check scores 0 until the repository is 90 days old.** It was created on 2026-10-11, so the check clears around 2027-01-09. Nothing to do but wait. (tracker: M3L-61)

## Unverified

Nothing at present.

## What this project will not do

- **Take a live dependency on itself.** A consumer copies a pinned release, on purpose. There is no package to install and no URL to link at run time.
- **Ship runtime code in a component.** The components are plain HTML and CSS. Motion drops to zero through the tokens, not through script.
- **Add a dependency to the resolver or the docs kit.** The resolver in `source/lib/design-tokens.mjs` and the docs kit have none, and they are copied into every consumer.
- **Reuse a published tag.** A release is immutable, and a bad one is fixed by the next version.
