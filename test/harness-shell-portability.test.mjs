// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// guard-shell-portability.mjs blocks a Bash command that is certain to fail in the shell Claude Code runs it
// in. The shell and the platform are arguments of `findProblems`, so the rules are tested here on any machine.
// One subprocess run checks the entry point the way the harness runs it: hook JSON on stdin, exit 2 to block.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { findProblems } from "../.claude/hooks/guard-shell-portability.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hook = path.join(root, ".claude/hooks/guard-shell-portability.mjs");

const ZSH = { shell: "/bin/zsh", platform: "linux" };
const MAC = { shell: "/bin/bash", platform: "darwin" };

describe("guard-shell-portability: zsh", () => {
  const blocked = ["grep --include=*.ts foo .", "grep -rn --include=*.mjs foo .", "curl https://example.test/a?page=1"];
  for (const command of blocked) {
    it(`blocks ${command}`, () => {
      assert.ok(findProblems(command, ZSH).length > 0);
    });
  }

  const allowed = ["grep --include='*.ts' foo .", "grep --include='*.mjs' foo .", "curl 'https://example.test/a?page=1'", "ls -la", "git status --short"];
  for (const command of allowed) {
    it(`allows ${command}`, () => {
      assert.deepEqual(findProblems(command, ZSH), []);
    });
  }

  it("does not fire under bash", () => {
    assert.deepEqual(findProblems("grep --include=*.ts foo .", { shell: "/bin/bash", platform: "linux" }), []);
  });

  it("does not read a glob named in a commit message as a command", () => {
    assert.deepEqual(findProblems("git commit -m 'grep --include=*.ts is fine in text'", ZSH), []);
  });
});

describe("guard-shell-portability: macOS (BSD tools)", () => {
  const blocked = ["sed -i 's/a/b/' file.txt", "cat -A file.txt", "head -n 0 file.txt", "head -n -3 file.txt"];
  for (const command of blocked) {
    it(`blocks ${command}`, () => {
      assert.ok(findProblems(command, MAC).length > 0);
    });
  }

  const allowed = ["sed -i '' 's/a/b/' file.txt", "sed -i.bak 's/a/b/' file.txt", "cat -vet file.txt", "head -n 5 file.txt"];
  for (const command of allowed) {
    it(`allows ${command}`, () => {
      assert.deepEqual(findProblems(command, MAC), []);
    });
  }

  it("does not fire on Linux", () => {
    assert.deepEqual(findProblems("sed -i 's/a/b/' file.txt", { shell: "/bin/bash", platform: "linux" }), []);
  });
});

describe("guard-shell-portability: as the harness runs it", () => {
  // Under SHELL=/bin/zsh the zsh rules apply on every platform, so these results do not depend on the host.
  const run = (input) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
    return spawnSync("node", [hook], { input, encoding: "utf8", env: { ...env, SHELL: "/bin/zsh" } });
  };
  const payload = (command) => JSON.stringify({ tool_name: "Bash", cwd: root, tool_input: { command } });

  it("exits 0 and says nothing for a command that works", () => {
    const r = run(payload("ls -la"));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "");
  });

  it("exits 2 with the reason on stderr for a command that is certain to fail", () => {
    const r = run(payload("grep --include=*.ts foo ."));
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Blocked/);
    assert.match(r.stderr, /no matches found/);
  });

  // PreSkillShellCommand (Claude Code 2.1.332) carries the command in tool_input.command too, plus the skill's name.
  const skillPayload = (command) =>
    JSON.stringify({
      hook_event_name: "PreSkillShellCommand",
      tool_name: "Bash",
      cwd: root,
      command_name: "writing-commits",
      command_source: "projectSettings",
      invoked_by: "user",
      tool_input: { command },
    });

  it("blocks a skill's inline shell command that is certain to fail", () => {
    const r = run(skillPayload("grep --include=*.ts foo ."));
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Blocked/);
  });

  it("lets a skill's inline shell command that works run", () => {
    const r = run(skillPayload("git status --short"));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "");
  });

  it("exits 0 when the payload has no command", () => {
    assert.equal(run(JSON.stringify({ tool_name: "Bash", tool_input: {} })).status, 0);
  });

  it("fails closed on a payload it cannot read", () => {
    const r = run("not json");
    assert.equal(r.status, 2);
    assert.match(r.stderr, /could not read the hook payload/);
  });
});
