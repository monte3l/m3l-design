// require-signoff.sh, run as the harness runs it (hook JSON on stdin): a `git commit` without `-s` or
// `--signoff` exits 2, everything else exits 0. Quoted text and heredoc bodies must not count as flags,
// and the settings file must register it first on Bash, fail-closed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hook = path.join(root, ".claude/hooks/require-signoff.sh");
const run = (input) => spawnSync("bash", [hook], { input, encoding: "utf8" });
const check = (command) => run(JSON.stringify({ tool_name: "Bash", tool_input: { command } })).status;

describe("require-signoff.sh", () => {
  const blocked = [
    'git commit -m "feat: add x"',
    "git commit",
    'git -C /tmp/repo commit -m "x"',
    'git -c user.name=a commit -m "x"',
    'GIT_EDITOR=true git commit --amend',
    'git add . && git commit -m "x"',
    'git commit -m "x -s"',
    "git commit -m 'x --signoff'",
    'git commit -S -m "x"',
  ];
  const allowed = [
    'git commit -s -m "feat: add x"',
    'git commit --signoff -m "x"',
    'git commit -sS -m "x"',
    'git commit -sm "x"',
    'git -C /tmp/repo commit -s -m "x"',
    'git add . && git commit -s -m "x"',
    "git status",
    "git log --oneline",
    'echo "git commit -m x"',
    'git commit -s -F - <<EOF\nfeat: x\n\ngit commit -m y\nEOF',
  ];
  for (const command of blocked) {
    it(`blocks: ${command}`, () => assert.equal(check(command), 2));
  }
  for (const command of allowed) {
    it(`allows: ${command}`, () => assert.equal(check(command), 0));
  }
  it("explains the fix on stderr", () => {
    const r = run(JSON.stringify({ tool_input: { command: 'git commit -m "x"' } }));
    assert.match(r.stderr, /git commit -s/);
  });
  it("passes a payload with no command", () => assert.equal(run("{}").status, 0));
});

describe("require-signoff.sh registration", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
  const bash = settings.hooks.PreToolUse.find((group) => group.matcher === "Bash");
  it("is the first Bash hook and fails closed", () => {
    const [first] = bash.hooks;
    assert.match(first.command, /\.claude\/hooks\/require-signoff\.sh"$/);
    assert.equal(first.onFailure, "block");
    assert.ok(first.timeout > 0);
  });
  it("is executable", () => {
    assert.ok(fs.statSync(hook).mode & 0o111);
  });
});
