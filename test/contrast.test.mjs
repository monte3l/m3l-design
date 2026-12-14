// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * The contrast gate. `source/foundations/contrast.md` lists token pairs with
 * a hex, a ratio and a WCAG floor per theme. This test resolves every listed
 * token from the DTCG source for its theme, then fails if a table's hex is
 * not the token's value, if its ratio is not the WCAG 2.2 ratio of those
 * values (to two decimals), or if the ratio is below the row's floor. A token
 * change that moves a pair, or a new row with a wrong number, fails here
 * instead of shipping a stale table.
 *
 * Three table shapes are read: the per-theme tables (Foreground, Background,
 * Hex, Ratio, Floor) under a heading that names the theme, and the component
 * tables (Pair, `a` on `b`, Light, Dark, Floor).
 *
 * Run with `node --test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import * as lib from "../source/lib/design-tokens.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const doc = readFileSync(path.join(root, "source/foundations/contrast.md"), "utf8");

const system = await lib.loadDesignSystem(path.join(root, "source/dtcg"));
const colors = Object.fromEntries(
  ["light", "dark"].map((theme) => [
    theme,
    new Map(
      lib
        .flattenColors(lib.resolveTheme(system, theme, "default"))
        .map((t) => [t.name, t.value]),
    ),
  ]),
);

/** WCAG 2.2 relative luminance of a `#rrggbb` colour. */
function luminance(hex) {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.2 contrast ratio of two `#rrggbb` colours. */
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The theme a heading names, or null. */
function themeOf(heading) {
  const dark = /\bdark\b/i.test(heading);
  const light = /\blight\b/i.test(heading);
  if (dark === light) return null;
  return dark ? "dark" : "light";
}

const tick = (cell) => /^`([a-z0-9-]+)`$/.exec(cell)?.[1];
const ON_RE = /^`([a-z0-9-]+)` on `([a-z0-9-]+)`$/;
const HEX_RE = /^(#[0-9a-f]{6}) on (#[0-9a-f]{6})$/;

/** Every checkable row in the document: { line, theme, fg, bg, hex?, ratio, floor }. */
function parseRows(text) {
  const rows = [];
  let theme = null;
  text.split("\n").forEach((raw, index) => {
    const line = index + 1;
    if (raw.startsWith("#")) {
      theme = themeOf(raw);
      return;
    }
    if (!raw.startsWith("|")) return;
    const cells = raw.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length === 5 && tick(cells[0]) && tick(cells[1])) {
      const hex = HEX_RE.exec(cells[2]);
      assert.ok(theme, `contrast.md:${line}: a per-theme row under a heading that names no theme`);
      assert.ok(hex, `contrast.md:${line}: hex cell "${cells[2]}" is not "#xxxxxx on #xxxxxx"`);
      rows.push({
        line,
        theme,
        fg: tick(cells[0]),
        bg: tick(cells[1]),
        hex: [hex[1], hex[2]],
        ratio: cells[3],
        floor: Number(cells[4]),
      });
      return;
    }
    const pair = cells.length === 5 ? ON_RE.exec(cells[1]) : null;
    if (pair) {
      for (const [t, ratio] of [["light", cells[2]], ["dark", cells[3]]]) {
        rows.push({ line, theme: t, fg: pair[1], bg: pair[2], ratio, floor: Number(cells[4]) });
      }
    }
  });
  return rows;
}

const rows = parseRows(doc);

describe("contrast gate (source/foundations/contrast.md)", () => {
  it("finds the tables", () => {
    assert.ok(rows.length > 300, `expected the full tables, parsed ${rows.length} rows`);
  });

  for (const pair of ["color-ink-neutral", "color-ground-neutral"]) {
    for (const theme of ["light", "dark"]) {
      it(`covers ${pair} in ${theme}`, () => {
        assert.ok(
          rows.some((r) => r.theme === theme && (r.fg === pair || r.bg === pair)),
          `no ${theme} row for ${pair}`,
        );
      });
    }
  }

  for (const row of rows) {
    it(`line ${row.line}: ${row.fg} on ${row.bg} (${row.theme})`, () => {
      const where = `contrast.md:${row.line} (${row.theme})`;
      const fg = colors[row.theme].get(row.fg);
      const bg = colors[row.theme].get(row.bg);
      assert.ok(fg, `${where}: no colour token ${row.fg}`);
      assert.ok(bg, `${where}: no colour token ${row.bg}`);
      if (row.hex) {
        assert.deepEqual(row.hex, [fg, bg], `${where}: hex cell does not match the tokens`);
      }
      const ratio = contrast(fg, bg);
      assert.equal(row.ratio, ratio.toFixed(2), `${where}: ratio is ${ratio.toFixed(2)}`);
      assert.ok(ratio >= row.floor, `${where}: ${ratio.toFixed(2)} is below the ${row.floor} floor`);
    });
  }
});
