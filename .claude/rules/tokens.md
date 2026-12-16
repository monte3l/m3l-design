---
paths:
  - "source/dtcg/**"
  - "source/tokens.json"
  - "source/lib/design-tokens.mjs"
  - "bin/build-design-tokens.mjs"
---

# Tokens

- **`source/dtcg/` is canonical.** `m3l.resolver.json` lists the sets and modifiers. `source/lib/design-tokens.mjs` is the only resolver, with zero dependencies, and hard-codes the merge order and each file name. `assertResolverShape` fails at load time if the manifest stops matching them, so a renamed or reordered token file means editing the constants at the top of the resolver as well.
- **`source/tokens.json` is only a test oracle.** Nothing reads it to build. `test/design-tokens.test.mjs` checks that the resolver's output matches it family by family, for both themes. Adding or changing a token means updating `tokens.json` too, or the parity test fails.
- **The resolver has an outside consumer.** `m3l-groundwork` imports `source/lib/design-tokens.mjs` and holds the negative-path resolver tests. Treat its exports as a public API.
- **The type styles are a fixed set.** `STYLE_NAMES` in the resolver lists them, and `deriveTypeTreatment` throws if the DTCG source lacks one or its `org.monte3l.m3l-design` extension.
- **Flat families are listed by hand in the build.** `renderSharedVars` in `bin/build-design-tokens.mjs` emits each one (`space`, `display-size`, `display-weight`, `display-line-height` and the rest) with a `flattenFamily` call, and single tokens such as `--font-display` and `--display-tracking` with their own line, so a new family needs a line there as well as in `source/dtcg/`. An em-authored token (`paragraph-spacing`, `display-tracking`) is stored in rem with an em extension and read with `requireEm`. The display tokens are not a type style: `STYLE_NAMES` keeps its one `display` style and does not grow with them.
- **A token change is a Conventional Commit whose type is its semver bump, with the token's name in the subject**, even a one-value tweak: the release workflow writes the version and `CHANGELOG.md` from it, and consumers read the changelog to decide whether to re-sync. Report the before and after contrast ratios and any new value that equals a sibling token (for example a text step that lands on `color-text-secondary`) in the pull request body. The general commit-type rules (breaking changes, `feat` and `fix`, the `payload-commits` lane) stay in CLAUDE.md under Git workflow.
- For token work, run `/add-token`: it walks the DTCG source, `tokens.json`, contrast tables, regeneration and the changelog in order. It rarely triggers on its own, so invoke it deliberately.
