// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// A release run can wait for an approval while main moves on. So release.yml
// must build the released commit, never the run's own, and tell finalize which
// commit it built.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");

test("the release assets are built from the released commit", () => {
  for (const key of ["ref", "RELEASED_SHA", "built-sha"]) {
    const value = workflow.match(new RegExp(`^ +${key}: (.+)$`, "m"))?.[1];
    assert.equal(value, "$" + "{{ fromJSON(needs.prepare.outputs.outputs_json).sha }}", key);
  }
  assert.match(workflow, /package-release\.sh "\$TAG" "\$RELEASED_SHA" dist/);
  assert.doesNotMatch(workflow, /GITHUB_SHA|github\.sha/);
});

test("prepare and finalize are pinned to the same commit", () => {
  const pins = [...workflow.matchAll(/release-(prepare|finalize)\.yml@([0-9a-f]{40}) /g)];
  assert.deepEqual(
    pins.map((pin) => pin[1]),
    ["prepare", "finalize"],
  );
  assert.equal(pins[0][2], pins[1][2]);
});
