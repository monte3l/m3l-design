---
paths:
  - "source/docs-kit/**"
  - "source/components/**"
  - "bin/check.mjs"
  - "bin/doc-parity.mjs"
  - "artifact/**"
---

# Docs kit and this repository's docs check

- **The docs kit is part of the payload and is public API.** `source/docs-kit/` is vendored into every consumer by `sync-design.sh`, so removing or renaming a `docs.config.mjs` key, a command or a flag is major, and adding one is minor. Its contract is `source/docs-kit/README.md`. Keep it dependency-free, and keep project-specific values in the consumer's config, never in the kit.
- **This repository publishes no docs site** (tracker: M3L-298). Its docs are the Markdown GitHub renders, and `bin/check.mjs` checks them: links and anchors, the markdown rules, `SHA256SUMS`, and each parity module in its `PARITY` list. `bin/doc-parity.mjs` fails when a `bundle.css` block lacks a README or preview (or the reverse), when a doc names a token `tokens.css` does not declare, or when the newest CHANGELOG release is not `Version adopted`. The check does not import the docs kit: `bin/lib/parity.mjs` is a copy of the kit's, and `bin/lib/markdown-checks.mjs` is a copy of monte3l/.github's, so a fix there belongs here too.
