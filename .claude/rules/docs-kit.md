---
paths:
  - "source/docs-kit/**"
  - "source/components/**"
  - "docs.config.mjs"
  - "scripts/**"
  - "artifact/**"
---

# Docs kit and this repository's site

- **The docs kit is part of the payload and is public API.** `source/docs-kit/` is vendored into every consumer by `sync-design.sh`, so removing or renaming a `docs.config.mjs` key, a command or a flag is major, and adding one is minor. Its contract is `source/docs-kit/README.md`. Keep it dependency-free, and keep project-specific values in the consumer's config, never in the kit.
- **This repository's own site** (design.monte3l.com) builds from the root through `docs.config.mjs` (`designDir: "."`). Two generators in `scripts/site/` render the token reference from `tokens.css` and the component gallery from `artifact/components/*/preview.html`. A preview that uses `<script>` or an `on*` handler fails the build, because the site's CSP allows neither. `scripts/doc-parity.mjs` fails when a `bundle.css` block lacks a README or preview (or the reverse), when a doc names a token `tokens.css` does not declare, or when the newest CHANGELOG release is not `Version adopted`.
