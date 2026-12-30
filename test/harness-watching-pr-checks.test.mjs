// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// The watching-pr-checks skill's draft step: a draft cannot be merged, so the skill marks it ready and
// reads the checks again before it asks about the merge, and `gh pr ready` is never pre-approved.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skill = fs.readFileSync(path.join(root, ".claude/skills/watching-pr-checks/SKILL.md"), "utf8");
const section = (from, to) => skill.slice(skill.indexOf(from), skill.indexOf(to));

describe("watching-pr-checks draft handling", () => {
  it("step 1 reads isDraft", () => {
    assert.ok(section("### 1", "### 2").includes("gh pr view --json number,headRefName,state,isDraft"));
  });

  it("step 3a stops on a kept draft, then marks ready, repeats step 2, then merges", () => {
    const step = section("### 3a", "### 3b");
    const order = [
      step.search(/keep\s+the\s+PR\s+a\s+draft/u),
      step.indexOf("gh pr ready <number>"),
      step.search(/repeat\s+step\s+2\s+once/u),
      step.indexOf("gh pr merge <number>"),
    ];
    assert.ok(order.every((index) => index >= 0), `a step is missing: ${order}`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  });

  it("does not pre-approve gh pr ready", () => {
    const allowed = skill.match(/^allowed-tools: (.*)$/mu);
    assert.ok(allowed);
    assert.doesNotMatch(allowed[1], /gh pr (ready|\*)/u);
  });
});
