// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// The subagent-rows mod draws each subagent row from payload text: an agent's name and effort come from agent
// files and plugins. An escape sequence in either must never reach the terminal, because it could repaint the
// screen, set the window title (OSC) or forge a row segment. Since groundwork 1.7.0 the mod's row-format.mjs removes
// whole escape sequences and every C0 and C1 control character, and register.mjs runs the payload text through it.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEffort, renderAgentRow } from "../.claude/skills/subagent-rows/hooks/register.mjs";
import { sanitizeDisplayText } from "../.claude/skills/subagent-rows/hooks/row-format.mjs";

const ESC = "\u001b";
const BEL = "\u0007";
const CSI = "\u009b";

// Plain text with every C0 and C1 control character removed, so a test can look for what must not be there.
const hasControl = (text) => [...text].some((ch) => ch.charCodeAt(0) < 32 || (ch.charCodeAt(0) >= 127 && ch.charCodeAt(0) <= 159));
// The mod's own palette adds SGR styles (ESC [ ... m). Take those out, then nothing control-like may be left.
const withoutSgr = (text) => text.replace(new RegExp(`${ESC}\\[[0-9;]*m`, "g"), "");

describe("sanitizeDisplayText", () => {
  it("removes control characters and the escape sequences they open, and keeps the text around them", () => {
    // ESC takes the character after it, and the 8-bit CSI takes its final byte `d`.
    assert.equal(sanitizeDisplayText(`a${ESC}b${BEL}c${CSI}d\u007fe\u0000f`), "acef");
    assert.equal(sanitizeDisplayText(`a\u0001b\u007fc\u0085d`), "abcd");
  });

  it("leaves ordinary and non-ASCII text alone", () => {
    assert.equal(sanitizeDisplayText("code-reviewer é 日本"), "code-reviewer é 日本");
  });
});

describe("formatEffort", () => {
  it("cleans a string effort", () => {
    assert.equal(formatEffort(`high${ESC}[2J`), "high");
  });

  it("returns null for an effort that is only control characters or empty", () => {
    assert.equal(formatEffort(`${ESC}${BEL}`), null);
    assert.equal(formatEffort(""), null);
  });

  it("still formats a numeric effort and rejects other types", () => {
    assert.equal(typeof formatEffort(8000), "string");
    assert.equal(formatEffort({}), null);
  });
});

describe("renderAgentRow: payload text never reaches the terminal as a control sequence", () => {
  it("strips an OSC title sequence from the name", () => {
    const row = renderAgentRow({ name: `${ESC}]0;pwned${BEL}reviewer` }, {});
    assert.equal(typeof row, "string");
    assert.equal(hasControl(withoutSgr(row)), false);
    assert.ok(row.includes("reviewer"));
  });

  it("strips a CSI screen-clear from the type when there is no name", () => {
    const row = renderAgentRow({ type: `${CSI}2Jexplorer` }, {});
    assert.equal(hasControl(withoutSgr(row)), false);
    assert.ok(row.includes("explorer"));
  });

  it("strips escape sequences from the effort segment", () => {
    const row = renderAgentRow({ name: "reviewer", effort: `high${ESC}]0;x${BEL}` }, {});
    assert.equal(hasControl(withoutSgr(row)), false);
  });

  it("leaves Claude Code's own row when the name cleans to nothing", () => {
    assert.equal(renderAgentRow({ name: `${ESC}${BEL}` }, {}), null);
  });

  it("still renders a normal name", () => {
    const row = renderAgentRow({ name: "code-reviewer", effort: "medium" }, {});
    assert.ok(row.includes("code-reviewer"));
    assert.ok(row.includes("medium"));
  });
});
