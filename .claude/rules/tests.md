---
paths:
  - "test/**"
  - "tools/fuzz/**"
  - "bin/*.sh"
  - "source/docs-kit/check-live.mjs"
---

# Tests under the sandbox

Claude Code runs commands in the organization's sandbox, so a test that works in a plain shell can fail there. Three rules keep them working (tracker: M3L-168):

- **A fixture that makes a git commit passes `-c commit.gpgsign=false`** (and `-c tag.gpgsign=false` for a tag). The sandbox cannot reach `~/.gnupg`, so a global `commit.gpgsign` fails the commit. The fixtures in `test/docs-kit/` share an `IDENT` array that carries it; reuse that pattern.
- **Temporary files go under `$TMPDIR`.** In a test use `mkdtemp(path.join(tmpdir(), "m3l-name-"))`: `os.tmpdir()` reads `$TMPDIR`. A shell script uses a template, `mktemp -d "${TMPDIR:-/tmp}/name.XXXXXX"`, because on macOS a bare `mktemp` writes under `/var/folders`, which the sandbox refuses. Never a fixed path such as `/tmp/fixture`.
- **Node's built-in `fetch` ignores the proxy** and fails with `ENOTFOUND`. Set `NODE_USE_ENV_PROXY=1` on the one command that needs the network, never globally, because a stub server on `127.0.0.1` would then go through the proxy. Here that is `source/docs-kit/check-live.mjs`: run it in the sandbox as `NODE_USE_ENV_PROXY=1 node source/docs-kit/check-live.mjs --site _site`. No test needs the network.
