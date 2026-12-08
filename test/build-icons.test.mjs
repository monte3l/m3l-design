// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Checks the icon glyph set: the committed files match what the build writes,
 * every glyph keeps the grid rules, and the status glyphs pasted into the
 * Callout README, the docs kit and the previews are the set's own markup.
 *
 * Run with `node --test`.
 */
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { build, check, ICON_DIR, iconFiles, main } from "../bin/build-icons.mjs";
import { GRID, GROUPS, ICONS, iconBody, iconInline, iconPoints, iconSvg } from "../bin/lib/icon-geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const names = Object.keys(ICONS);

/** Run `main` with console output captured, so a test prints nothing. */
async function quietly(fn) {
  const { log, error } = console;
  const lines = [];
  console.log = (...args) => lines.push(args.join(" "));
  console.error = (...args) => lines.push(args.join(" "));
  try {
    return { code: await fn(), lines };
  } finally {
    console.log = log;
    console.error = error;
  }
}

describe("icon set files", () => {
  it("are current", async () => {
    assert.deepEqual(await check(), []);
  });

  it("pass `main --check` and refuse an unknown option", async () => {
    assert.equal((await quietly(() => main(["--check"]))).code, 0);
    const refused = await quietly(() => main(["--write"]));
    assert.equal(refused.code, 2);
    assert.match(refused.lines.join("\n"), /unknown option --write/);
  });

  it("report a stale, a missing and a stray file", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-icons-"));
    try {
      assert.deepEqual((await check(dir)).length, iconFiles().length);
      await build(dir);
      assert.deepEqual(await check(dir), []);
      await writeFile(path.join(dir, "info.svg"), "<svg/>\n");
      await rm(path.join(dir, "file.svg"));
      await writeFile(path.join(dir, "old.svg"), "<svg/>\n");
      await writeFile(path.join(dir, "README.md"), "# kept\n");
      assert.deepEqual((await check(dir)).sort(), ["file.svg is missing", "info.svg is out of date", "old.svg is not in the set"]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("has a manifest that lists every glyph once, in a known group", async () => {
    const manifest = JSON.parse(await readFile(path.join(ICON_DIR, "icons.json"), "utf8"));
    assert.deepEqual(manifest.grid, GRID);
    assert.deepEqual(
      manifest.icons.map((icon) => icon.name),
      names,
    );
    for (const icon of manifest.icons) {
      assert.equal(icon.file, `${icon.name}.svg`);
      assert.ok(Object.hasOwn(GROUPS, icon.group), `${icon.name}: unknown group ${icon.group}`);
      assert.ok(icon.title.length > 0);
    }
  });
});

describe("grid rules", () => {
  for (const name of names) {
    describe(name, () => {
      const svg = iconSvg(name);

      it("is MIT, decorative and stroke-only in currentColor", () => {
        assert.ok(svg.includes(`SPDX-License-${"Identifier"}: MIT`));
        assert.match(svg, /<svg [^>]*viewBox="0 0 20 20"[^>]*fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">/);
        assert.doesNotMatch(iconBody(name), /fill=|stroke=|style=|class=| id=|#[0-9a-f]{3,8}\b/i);
      });

      it("keeps every centre-line point inside the live area", () => {
        const [low, high] = GRID.live;
        const outside = iconPoints(name).filter(([x, y]) => x < low || x > high || y < low || y > high);
        assert.deepEqual(outside, []);
      });
    });
  }

  it("gives every glyph a different body", () => {
    const bodies = names.map(iconBody);
    assert.equal(new Set(bodies).size, bodies.length);
  });

  it("refuses an unknown glyph and an unsupported path command", () => {
    assert.throws(() => iconBody("nope"), /no icon named "nope"/);
    const saved = ICONS.file.body;
    // ICONS is frozen one level deep only, so a test can swap a body to reach the guard.
    ICONS.file.body = [["path", { d: "M2 2C4 4 6 6 8 8" }]];
    try {
      assert.throws(() => iconPoints("file"), /path command C is not supported/);
    } finally {
      ICONS.file.body = saved;
    }
  });
});

describe("file glyphs", () => {
  it("draw every file kind as the file glyph with a mark inside the page", () => {
    const kinds = names.filter((name) => ICONS[name].group === "kinds");
    assert.ok(kinds.length > 0);
    for (const name of kinds) {
      assert.ok(name.startsWith("file-"), `${name}: a file kind is named file-<kind>`);
      assert.ok(iconBody(name).startsWith(iconBody("file")), `${name} does not start with the file glyph`);
      assert.ok(iconBody(name).length > iconBody("file").length, `${name} has no mark`);
    }
  });

  it("draw each root folder as its folder with a mark added", () => {
    for (const [root, base] of [
      ["folder-root", "folder"],
      ["folder-root-open", "folder-open"],
    ]) {
      assert.ok(iconBody(root).startsWith(iconBody(base)), `${root} does not start with ${base}`);
      assert.ok(iconBody(root).length > iconBody(base).length, `${root} has no mark`);
    }
  });
});

describe("workbench glyphs", () => {
  // Codicon IDs checked against the Codicon library listing in the VS Code
  // product icon reference (code.visualstudio.com/api/references/icons-in-labels,
  // read 2026-12-08). A product icon theme maps a glyph to its ID as it is.
  const CODICON_IDS = new Set([
    "files",
    "search",
    "source-control",
    "debug-alt",
    "extensions",
    "account",
    "settings-gear",
    "add",
    "close",
    "ellipsis",
    "chevron-right",
    "chevron-down",
    "chevron-left",
    "chevron-up",
    "refresh",
    "collapse-all",
    "filter",
    "check",
    "new-file",
    "new-folder",
  ]);

  it("are each named by a codicon ID from the reference", () => {
    const workbench = names.filter((name) => ICONS[name].group === "workbench");
    assert.deepEqual(workbench.sort(), [...CODICON_IDS].sort());
  });
});

describe("arc points", () => {
  const withBody = (d, fn) => {
    const saved = ICONS.file.body;
    ICONS.file.body = [["path", { d }]];
    try {
      return fn();
    } finally {
      ICONS.file.body = saved;
    }
  };

  it("add the extreme points an arc passes through, and only those", () => {
    // The upper half of a circle of radius 6 around (10, 17): its top is at y 11, its bottom (y 23) is not drawn.
    const points = withBody("M4 17a6 6 0 0 1 12 0", () => iconPoints("file"));
    assert.ok(points.some(([x, y]) => x === 10 && y === 11));
    assert.ok(!points.some(([, y]) => y > 17));
    // The same ends with the other sweep draw the lower half.
    const lower = withBody("M4 17a6 6 0 0 0 12 0", () => iconPoints("file"));
    assert.ok(lower.some(([x, y]) => x === 10 && y === 23));
  });

  it("refuse an elliptical or rotated arc", () => {
    assert.throws(() => withBody("M4 10a6 4 0 0 1 12 0", () => iconPoints("file")), /circular and unrotated/);
    assert.throws(() => withBody("M4 10a6 6 30 0 1 12 0", () => iconPoints("file")), /circular and unrotated/);
  });
});

describe("status glyphs", () => {
  const status = names.filter((name) => ICONS[name].group === "status");

  it("are the four Callout statuses", () => {
    assert.deepEqual(status, ["info", "success", "warning", "danger"]);
  });

  for (const file of [
    "source/components/Callout/README.md",
    "artifact/components/Callout/preview.html",
  ]) {
    it(`match the markup pasted in ${file}`, async () => {
      const text = await readFile(path.join(root, file), "utf8");
      for (const name of status) assert.ok(text.includes(iconInline(name)), `${file} lacks the ${name} glyph from the set`);
    });
  }

  it("match the markup the docs kit renders for GitHub alerts", async () => {
    const text = await readFile(path.join(root, "source/docs-kit/lib/markdown.mjs"), "utf8");
    for (const name of ["info", "warning", "danger"]) assert.ok(text.includes(iconInline(name)), `markdown.mjs lacks the ${name} glyph from the set`);
  });
});
