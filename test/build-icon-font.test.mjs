// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Checks the icon font, `source/icons/m3l-icons.woff`: the committed file is
 * a valid WOFF 1.0 wrapper around a TrueType font, its checksums hold, every
 * glyph sits at its code point inside the em, and each outline covers its
 * glyph's centre line with the inside of a ring left open.
 *
 * The file is read back with a small reader here rather than a font library,
 * so the test adds no dependency. The PR that added the font also checked it
 * with the OpenType Sanitizer (the check Chromium runs on every web font)
 * and fontTools, outside the repository.
 *
 * Run with `node --test`.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { ICON_DIR } from "../bin/build-icons.mjs";
import { glyphContours, iconFont, iconOutlines, iconStrokes, tableChecksum } from "../bin/lib/icon-font.mjs";
import { CODEPOINTS, codepointHex, FONT, ICONS, iconPoints } from "../bin/lib/icon-geometry.mjs";

const names = Object.keys(ICONS);
const EM = 1000;

/** The WOFF's tables by tag, and its header fields. */
function readWoff(buffer) {
  const count = buffer.readUInt16BE(12);
  const tables = new Map();
  for (let k = 0; k < count; k++) {
    const at = 44 + 20 * k;
    const tag = buffer.toString("latin1", at, at + 4);
    const [offset, compLength, origLength, checksum] = [4, 8, 12, 16].map((d) => buffer.readUInt32BE(at + d));
    tables.set(tag, { offset, compLength, origLength, checksum, data: buffer.subarray(offset, offset + origLength) });
  }
  return {
    signature: buffer.toString("latin1", 0, 4),
    flavor: buffer.readUInt32BE(4),
    length: buffer.readUInt32BE(8),
    totalSfntSize: buffer.readUInt32BE(16),
    tables,
  };
}

/** Rebuild the sfnt the WOFF wraps, in the same table order. */
function toSfnt(tables) {
  const tags = [...tables.keys()];
  const header = Buffer.alloc(12 + 16 * tags.length);
  header.writeUInt32BE(0x00010000, 0);
  header.writeUInt16BE(tags.length, 4);
  const searchRange = 16 * 2 ** Math.floor(Math.log2(tags.length));
  header.writeUInt16BE(searchRange, 6);
  header.writeUInt16BE(Math.log2(searchRange / 16), 8);
  header.writeUInt16BE(tags.length * 16 - searchRange, 10);
  const bodies = [];
  let offset = header.length;
  tags.forEach((tag, k) => {
    const { data, checksum } = tables.get(tag);
    header.write(tag, 12 + 16 * k, "latin1");
    header.writeUInt32BE(checksum, 16 + 16 * k);
    header.writeUInt32BE(offset, 20 + 16 * k);
    header.writeUInt32BE(data.length, 24 + 16 * k);
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4);
    data.copy(padded);
    bodies.push(padded);
    offset += padded.length;
  });
  return Buffer.concat([header, ...bodies]);
}

/** Look a code point up in the format 4 subtable of `cmap`. */
function lookup(cmap, codepoint) {
  const sub = cmap.readUInt32BE(8);
  assert.equal(cmap.readUInt16BE(sub), 4);
  const count = cmap.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + 2 * count + 2;
  const deltas = starts + 2 * count;
  for (let k = 0; k < count; k++) {
    if (codepoint > cmap.readUInt16BE(ends + 2 * k)) continue;
    if (codepoint < cmap.readUInt16BE(starts + 2 * k)) return 0;
    return (codepoint + cmap.readUInt16BE(deltas + 2 * k)) & 0xffff;
  }
  return 0;
}

/**
 * The non-zero winding number of a point, with each contour taken as the
 * polygon through all its points. Off-curve points lie just outside the arc
 * they shape, so this is close enough for points well inside or outside.
 */
function winding(contours, [x, y]) {
  let total = 0;
  for (const contour of contours) {
    for (let k = 0; k < contour.length; k++) {
      const [x0, y0] = contour[k];
      const [x1, y1] = contour[(k + 1) % contour.length];
      const side = (x1 - x0) * (y - y0) - (x - x0) * (y1 - y0);
      if (y0 <= y && y1 > y && side > 0) total++;
      else if (y0 > y && y1 <= y && side < 0) total--;
    }
  }
  return total;
}

/** A grid point in font units, as the font draws it (y up). */
const toFont = ([x, y]) => [x * 50, (20 - y) * 50];

describe("icon font file", async () => {
  const buffer = await readFile(path.join(ICON_DIR, FONT.file));
  const woff = readWoff(buffer);

  it("is the bytes the build writes, on every run", () => {
    assert.ok(buffer.equals(iconFont()));
    assert.ok(iconFont().equals(iconFont()));
  });

  it("is a WOFF 1.0 wrapper around a TrueType font, every table stored as it is", () => {
    assert.equal(woff.signature, "wOFF");
    assert.equal(woff.flavor, 0x00010000);
    assert.equal(woff.length, buffer.length);
    assert.deepEqual([...woff.tables.keys()], ["OS/2", "cmap", "glyf", "head", "hhea", "hmtx", "loca", "maxp", "name", "post"]);
    for (const [tag, table] of woff.tables) {
      assert.equal(table.compLength, table.origLength, `${tag} is compressed`);
      assert.equal(table.offset % 4, 0, `${tag} is not 4-byte aligned`);
      // The head checksum counts its own checksum adjustment as 0.
      const data = tag === "head" ? Buffer.concat([table.data.subarray(0, 8), Buffer.alloc(4), table.data.subarray(12)]) : table.data;
      assert.equal(tableChecksum(data), table.checksum, `${tag} checksum`);
    }
  });

  it("wraps an sfnt whose size and checksum adjustment hold", () => {
    const sfnt = toSfnt(woff.tables);
    assert.equal(sfnt.length, woff.totalSfntSize);
    const head = woff.tables.get("head").data;
    assert.equal(head.readUInt32BE(12), 0x5f0f3cf5);
    assert.equal(head.readUInt16BE(18), EM);
    // The checksum of the whole sfnt, adjustment included, is the magic number.
    assert.equal(tableChecksum(sfnt), 0xb1b0afba);
  });

  it("names the font m3l-icons under MIT", () => {
    const name = woff.tables.get("name").data;
    const count = name.readUInt16BE(2);
    const strings = name.readUInt16BE(4);
    const found = {};
    for (let k = 0; k < count; k++) {
      const at = 6 + 12 * k;
      const [id, length, offset] = [name.readUInt16BE(at + 6), name.readUInt16BE(at + 8), name.readUInt16BE(at + 10)];
      found[id] = Buffer.from(name.subarray(strings + offset, strings + offset + length)).swap16().toString("utf16le");
    }
    assert.equal(found[1], FONT.family);
    assert.equal(found[13], "MIT License");
  });

  it("maps every code point to its glyph, and the glyph is not empty", () => {
    const cmap = woff.tables.get("cmap").data;
    const loca = woff.tables.get("loca").data;
    names.forEach((icon, index) => {
      const glyph = lookup(cmap, CODEPOINTS[icon]);
      assert.equal(glyph, index + 1, `${icon} is not at its code point`);
      assert.ok(loca.readUInt32BE(4 * (glyph + 1)) > loca.readUInt32BE(4 * glyph), `${icon} has no outline`);
    });
    assert.equal(lookup(cmap, 0x41), 0, "a letter must not map to a glyph");
  });

  it("keeps every glyph inside the stroke's box, one unit in from the em", () => {
    const glyf = woff.tables.get("glyf").data;
    const loca = woff.tables.get("loca").data;
    names.forEach((icon, index) => {
      const at = loca.readUInt32BE(4 * (index + 1));
      const box = [2, 4, 6, 8].map((d) => glyf.readInt16BE(at + d));
      assert.ok(box[0] >= 50 && box[1] >= 50 && box[2] <= 950 && box[3] <= 950, `${icon} leaves the box: ${box}`);
    });
  });
});

describe("code points", () => {
  it("give every glyph one Private Use Area code point, each once", () => {
    assert.deepEqual(Object.keys(CODEPOINTS).sort(), [...names].sort());
    const points = Object.values(CODEPOINTS);
    assert.equal(new Set(points).size, points.length);
    for (const point of points) assert.ok(point >= 0xe000 && point <= 0xf8ff, `U+${codepointHex(point)} is outside the Private Use Area`);
  });

  it("are listed in the manifest with the font", async () => {
    const manifest = JSON.parse(await readFile(path.join(ICON_DIR, "icons.json"), "utf8"));
    assert.deepEqual(manifest.font, FONT);
    for (const icon of manifest.icons) assert.equal(icon.codepoint, codepointHex(CODEPOINTS[icon.name]));
    assert.equal(codepointHex(0xe00a), "E00A");
  });
});

describe("outlines", () => {
  for (const name of names) {
    it(`${name} covers every point of its centre line`, () => {
      const contours = glyphContours(name);
      for (const point of iconPoints(name)) assert.notEqual(winding(contours, toFont(point)), 0, `${name}: ${point} is not filled`);
    });
  }

  it("leave the inside of a ring open and fill its stroke", () => {
    const contours = glyphContours("info");
    // The ring has radius 8 around (10, 10); the stem of the i is at x 10.
    assert.equal(winding(contours, toFont([5, 10])), 0);
    assert.notEqual(winding(contours, toFont([2, 10])), 0);
    assert.equal(winding(contours, toFont([0.5, 10])), 0);
  });

  it("wind every filled contour clockwise and every hole the other way", () => {
    for (const name of names) {
      const holes = iconOutlines(name).filter((contour) => contour.hole).length;
      const signs = glyphContours(name).map((contour) => {
        let sum = 0;
        for (let k = 0; k < contour.length; k++) {
          const [x0, y0] = contour[k];
          const [x1, y1] = contour[(k + 1) % contour.length];
          sum += x0 * y1 - x1 * y0;
        }
        return Math.sign(sum);
      });
      assert.equal(signs.filter((s) => s > 0).length, holes, `${name}: holes`);
    }
  });

  it("draw an arc as a band, in either sweep", () => {
    const { strokes } = iconStrokes("account");
    const arc = strokes.find((stroke) => stroke.kind === "arc");
    assert.ok(arc, "account has an arc");
    assert.ok(Math.abs(Math.abs(arc.sweep) - Math.PI) < 1e-9, "a half circle");
    const saved = ICONS.file.body;
    ICONS.file.body = [["path", { d: "M4 17a6 6 0 0 0 12 0" }]];
    try {
      const band = glyphContours("file");
      // The lower half of the circle around (10, 17): its bottom, (10, 23), is outside the grid but filled.
      assert.notEqual(winding(band, toFont([10, 23])), 0);
      assert.equal(winding(band, toFont([10, 11])), 0);
    } finally {
      ICONS.file.body = saved;
    }
  });
});

describe("refused geometry", () => {
  const withBody = (body, fn) => {
    const saved = ICONS.file.body;
    ICONS.file.body = body;
    try {
      return fn();
    } finally {
      ICONS.file.body = saved;
    }
  };

  it("an unknown glyph", () => {
    assert.throws(() => iconStrokes("nope"), /no icon named "nope"/);
  });

  it("an unsupported path command, an elliptical arc and an arc thinner than the stroke", () => {
    assert.throws(() => withBody([["path", { d: "M2 2C4 4 6 6 8 8" }]], () => iconStrokes("file")), /path command C is not supported/);
    assert.throws(() => withBody([["path", { d: "M4 10a6 4 0 0 1 12 0" }]], () => iconStrokes("file")), /circular and unrotated/);
    assert.throws(() => withBody([["path", { d: "M9 10a1 1 0 0 1 1 1" }]], () => iconOutlines("file")), /more than half the stroke/);
  });
});
