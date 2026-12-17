// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// A release run can wait for an approval while main moves on. So release.yml
// must build the released commit, never the run's own, prove first that it is
// on main, and tell finalize which commit it built.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
const RELEASED = "$" + "{{ fromJSON(needs.prepare.outputs.outputs_json).sha }}";

// The steps of the `package` job, each as its text, comments included.
const packageJob = workflow.slice(workflow.indexOf("\n  package:\n"), workflow.indexOf("\n  finalize:\n"));
const steps = packageJob.split(/^ {6}- /m).slice(1);

test("the release assets are built from the released commit", () => {
  for (const [key, count] of [
    ["RELEASED_SHA", 2],
    ["built-sha", 1],
  ]) {
    const values = [...workflow.matchAll(new RegExp(`^ +${key}: (.+)$`, "gm"))].map((m) => m[1]);
    assert.deepEqual(values, Array(count).fill(RELEASED), key);
  }
  assert.match(workflow, /package-release\.sh "\$TAG" "\$RELEASED_SHA" dist/);
  assert.doesNotMatch(workflow, /GITHUB_SHA|github\.sha/);
});

test("main is checked out with its history, and the switch runs before anything else", () => {
  assert.match(steps[0], /^uses: actions\/checkout@[0-9a-f]{40} /);
  assert.match(steps[0], /^ {10}ref: main$/m);
  assert.match(steps[0], /^ {10}fetch-depth: 0$/m);
  assert.match(steps[1], /^name: Switch to the released commit, which must be on main$/m);
  assert.equal(packageJob.match(/uses: /g).length, 1);
});

test("prepare and finalize are pinned to the same commit", () => {
  const pins = [...workflow.matchAll(/release-(prepare|finalize)\.yml@([0-9a-f]{40}) /g)];
  assert.deepEqual(
    pins.map((pin) => pin[1]),
    ["prepare", "finalize"],
  );
  assert.equal(pins[0][2], pins[1][2]);
});

const IDENT = ["-c", "commit.gpgsign=false", "-c", "user.name=Test", "-c", "user.email=test@example.com"];

function git(cwd, ...args) {
  const result = spawnSync("git", [...IDENT, ...args], { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

// main has two commits. `side` branches from the first and never reaches main.
function makeRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), "m3l-release-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git(dir, "init", "-q", "-b", "main");
  git(dir, "commit", "-q", "--allow-empty", "-m", "one");
  const first = git(dir, "rev-parse", "HEAD");
  git(dir, "commit", "-q", "--allow-empty", "-m", "two");
  const tip = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "-b", "side", first);
  git(dir, "commit", "-q", "--allow-empty", "-m", "side");
  const side = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "main");
  return { dir, first, tip, side };
}

// Runs the real script of the switch step.
function runSwitch(cwd, sha) {
  const script = steps[1].split(/^ {8}run: \|\n/m)[1].replace(/^ {10}/gm, "");
  return spawnSync("bash", ["-e", "-c", script], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, RELEASED_SHA: sha },
  });
}

test("the switch checks out a commit that is on main", (t) => {
  const { dir, first, tip } = makeRepo(t);
  for (const sha of [tip, first]) {
    git(dir, "checkout", "-q", "main");
    const result = runSwitch(dir, sha);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(git(dir, "rev-parse", "HEAD"), sha);
  }
});

test("the switch refuses a commit that is not on main, and anything but a full SHA", (t) => {
  const { dir, first, tip, side } = makeRepo(t);
  for (const [sha, message] of [
    [side, /is not in the history of main/],
    ["", /not a commit/],
    ["main", /not a commit/],
    [first.slice(0, 7), /not a commit/],
  ]) {
    const result = runSwitch(dir, sha);
    assert.equal(result.status, 1, `'${sha}' was accepted`);
    assert.match(result.stdout, message);
    assert.equal(git(dir, "rev-parse", "HEAD"), tip);
  }
});
