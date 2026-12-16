---
paths:
  - "test/**"
  - "tools/fuzz/**"
  - "bin/*.sh"
  - "source/docs-kit/check-live.mjs"
---

# Tests under the sandbox

The three sandbox rules are in `.claude/rules/sandbox-tests.md`, which the template sync keeps the same in every monte3l repository (tracker: M3L-168). How this repository meets them today:

| Rule | Here |
| --- | --- |
| No signing in a fixture commit | The fixtures in `test/docs-kit/` each define the same `IDENT` array, which carries `-c commit.gpgsign=false` (`build.test.mjs` inlines it); reuse that pattern, and add `-c tag.gpgsign=false` for a tag |
| Temporary files under `$TMPDIR` | A test uses `mkdtemp(path.join(tmpdir(), "m3l-name-"))`, and `os.tmpdir()` reads `$TMPDIR`. A shell script uses `mktemp -d "${TMPDIR:-/tmp}/name.XXXXXX"`, as `bin/sync-design.sh` does. Never a fixed path such as `/tmp/fixture` |
| Proxy variable only where needed | No test needs the network. Only `source/docs-kit/check-live.mjs` calls `fetch`, and it checks a consumer's deployed docs site, which this repository does not have. In a consumer's checkout, set the variable on that one command: `NODE_USE_ENV_PROXY=1 node design/source/docs-kit/check-live.mjs --site _site` |
