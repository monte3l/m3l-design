// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Builds the icon font, `m3l-icons.woff`, from the glyph geometry in
 * `icon-geometry.mjs`, with no dependency. A VS Code product icon theme takes
 * its glyphs only from a font, and VS Code recommends WOFF.
 *
 * A font glyph is filled, while the SVG glyphs are strokes, so each stroke is
 * turned into filled outlines that draw the same shape as the SVG at a stroke
 * of 2 with round caps and joins:
 *
 * - a straight segment is a rectangle as wide as the stroke;
 * - an arc is a band between two arcs one half stroke inside and outside it;
 * - a circle is a ring, its inner circle wound the other way so it stays open;
 * - every end and corner gets a disc one half stroke wide, which draws the
 *   round caps and the round joins.
 *
 * The outlines overlap and are not merged. TrueType fills with the non-zero
 * winding rule, so overlapping outlines wound the same way draw as their
 * union; each glyph also sets the OVERLAP_SIMPLE flag that Apple's spec asks
 * for. Curves are quadratic, one per 22.5 degrees of arc.
 *
 * The output is the same bytes on every run and every Node version: no
 * timestamp (the `head` dates are 0) and no compression (WOFF allows tables
 * stored as they are, and a VS Code extension ships zipped anyway). That is
 * what lets `build-icons.mjs --check` compare the file byte for byte and
 * `SHA256SUMS` cover it.
 *
 * Font metrics follow the codicon font: the glyph fills the em square, the
 * ascender is the full em and the descender is 0. One grid unit is 50 font
 * units, so the 20 unit grid is a 1000 unit em.
 */
import { CODEPOINTS, FONT, GRID, ICONS } from "./icon-geometry.mjs";

const EM = 1000;
const SCALE = EM / GRID.size;
const HALF = GRID.stroke / 2;
const STEP = Math.PI / 8;
const TURN = 2 * Math.PI;

/** The font's name strings, by name ID. */
const NAMES = Object.freeze({
  0: "Copyright 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l",
  1: FONT.family,
  2: "Regular",
  3: FONT.family,
  4: FONT.family,
  5: "Version 1.000",
  6: FONT.family,
  13: "MIT License",
  14: "https://spdx.org/licenses/MIT.html",
});

// ---------------------------------------------------------------------------
// Geometry: from the SVG elements to filled outlines, in grid units (y down).
// ---------------------------------------------------------------------------

/**
 * Points along a circular arc as a quadratic spline: on-curve points at both
 * ends and between pieces, one off-curve control point per piece. `sweep` is
 * signed, in radians, positive in the SVG direction (clockwise on screen).
 */
function arcPoints(cx, cy, r, from, sweep) {
  const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / STEP - 1e-9));
  const piece = sweep / pieces;
  const reach = r / Math.cos(piece / 2);
  const points = [[cx + r * Math.cos(from), cy + r * Math.sin(from), true]];
  for (let k = 0; k < pieces; k++) {
    const mid = from + piece * (k + 0.5);
    const end = from + piece * (k + 1);
    points.push([cx + reach * Math.cos(mid), cy + reach * Math.sin(mid), false]);
    points.push([cx + r * Math.cos(end), cy + r * Math.sin(end), true]);
  }
  return points;
}

/** A full circle as one closed contour. */
const circleContour = (cx, cy, r) => arcPoints(cx, cy, r, 0, TURN).slice(0, -1);

/**
 * Split a glyph into strokes: circles, and the straight segments and arcs of
 * its paths, plus every point where a stroke ends or turns. It reads the same
 * path commands as `iconPoints` (M, L, H, V, A, Z and their relative forms).
 */
export function iconStrokes(name) {
  const icon = ICONS[name];
  if (!icon) throw new Error(`no icon named ${JSON.stringify(name)}`);
  const strokes = [];
  const joints = [];
  for (const [tag, attrs] of icon.body) {
    if (tag === "circle") {
      strokes.push({ kind: "ring", cx: Number(attrs.cx), cy: Number(attrs.cy), r: Number(attrs.r) });
      continue;
    }
    const tokens = attrs.d.match(/[A-Za-z]|-?\d*\.?\d+/g);
    let x = 0;
    let y = 0;
    let start = [0, 0];
    let command = "";
    let i = 0;
    const next = () => Number(tokens[i++]);
    const lineTo = (nx, ny) => {
      strokes.push({ kind: "line", from: [x, y], to: [nx, ny] });
      x = nx;
      y = ny;
      joints.push([x, y]);
    };
    while (i < tokens.length) {
      if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++];
      const relative = command === command.toLowerCase();
      switch (command.toUpperCase()) {
        case "M": {
          const dx = next();
          const dy = next();
          x = relative ? x + dx : dx;
          y = relative ? y + dy : dy;
          start = [x, y];
          joints.push([x, y]);
          // Pairs after a moveto are linetos, as SVG defines.
          command = relative ? "l" : "L";
          break;
        }
        case "L": {
          const dx = next();
          const dy = next();
          lineTo(relative ? x + dx : dx, relative ? y + dy : dy);
          break;
        }
        case "H": {
          const v = next();
          lineTo(relative ? x + v : v, y);
          break;
        }
        case "V": {
          const v = next();
          lineTo(x, relative ? y + v : v);
          break;
        }
        case "A": {
          const r = next();
          const ry = next();
          const rotation = next();
          const large = next();
          const sweep = next();
          const dx = next();
          const dy = next();
          if (r !== ry || rotation !== 0) throw new Error(`icon ${name}: an arc must be circular and unrotated`);
          const [x0, y0] = [x, y];
          const [x1, y1] = [relative ? x + dx : dx, relative ? y + dy : dy];
          // The centre, from the SVG endpoint parameterisation with rx = ry and no rotation.
          const [mx, my] = [(x0 - x1) / 2, (y0 - y1) / 2];
          const half = Math.hypot(mx, my);
          const reach = Math.sqrt(Math.max(0, r * r - half * half)) / half;
          const sign = large === sweep ? -1 : 1;
          const [cx, cy] = [(x0 + x1) / 2 + sign * reach * my, (y0 + y1) / 2 - sign * reach * mx];
          const radius = Math.max(r, half);
          const from = Math.atan2(y0 - cy, x0 - cx);
          const to = Math.atan2(y1 - cy, x1 - cx);
          const span = sweep ? (((to - from) % TURN) + TURN) % TURN : -((((from - to) % TURN) + TURN) % TURN);
          strokes.push({ kind: "arc", cx, cy, r: radius, from, sweep: span });
          x = x1;
          y = y1;
          joints.push([x, y]);
          break;
        }
        case "Z":
          if (x !== start[0] || y !== start[1]) lineTo(start[0], start[1]);
          break;
        default:
          throw new Error(`icon ${name}: path command ${command} is not supported`);
      }
    }
  }
  return { strokes, joints };
}

/**
 * The filled outlines of a glyph, in grid units with y down. Each contour is
 * a list of [x, y, onCurve] points and a `hole` flag for the inside of a ring.
 */
export function iconOutlines(name) {
  const { strokes, joints } = iconStrokes(name);
  const contours = [];
  for (const stroke of strokes) {
    if (stroke.kind === "ring") {
      contours.push({ hole: false, points: circleContour(stroke.cx, stroke.cy, stroke.r + HALF) });
      contours.push({ hole: true, points: circleContour(stroke.cx, stroke.cy, stroke.r - HALF) });
    } else if (stroke.kind === "line") {
      const [[x0, y0], [x1, y1]] = [stroke.from, stroke.to];
      const length = Math.hypot(x1 - x0, y1 - y0);
      // A dot (a segment shorter than the stroke) is drawn by its discs alone.
      if (length < GRID.stroke / 2) continue;
      const [nx, ny] = [(-(y1 - y0) / length) * HALF, ((x1 - x0) / length) * HALF];
      contours.push({
        hole: false,
        points: [
          [x0 + nx, y0 + ny, true],
          [x1 + nx, y1 + ny, true],
          [x1 - nx, y1 - ny, true],
          [x0 - nx, y0 - ny, true],
        ],
      });
    } else {
      const { cx, cy, r, from, sweep } = stroke;
      if (r <= HALF) throw new Error(`icon ${name}: an arc's radius must be more than half the stroke`);
      contours.push({
        hole: false,
        points: [...arcPoints(cx, cy, r + HALF, from, sweep), ...arcPoints(cx, cy, r - HALF, from + sweep, -sweep)],
      });
    }
  }
  const seen = new Set();
  for (const [x, y] of joints) {
    const key = `${Math.round(x * SCALE)},${Math.round(y * SCALE)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    contours.push({ hole: false, points: circleContour(x, y, HALF) });
  }
  return contours;
}

/** Twice the signed area of a contour, by the shoelace formula. */
function area(points) {
  let sum = 0;
  for (let k = 0; k < points.length; k++) {
    const [x0, y0] = points[k];
    const [x1, y1] = points[(k + 1) % points.length];
    sum += x0 * y1 - x1 * y0;
  }
  return sum;
}

/**
 * The glyph in font units: y up, integer coordinates, filled contours wound
 * clockwise and holes counter-clockwise, as TrueType expects. Points that
 * rounding makes equal are merged, keeping an on-curve point if either was.
 */
export function glyphContours(name) {
  const contours = [];
  for (const { hole, points } of iconOutlines(name)) {
    const merged = [];
    for (const [x, y, on] of points) {
      const point = [Math.round(x * SCALE), Math.round((GRID.size - y) * SCALE), on];
      const last = merged.at(-1);
      if (last && last[0] === point[0] && last[1] === point[1]) last[2] ||= on;
      else merged.push(point);
    }
    while (merged.length > 1 && merged[0][0] === merged.at(-1)[0] && merged[0][1] === merged.at(-1)[1]) merged[0][2] ||= merged.pop()[2];
    if (merged.length < 3) continue;
    // In y-up coordinates a clockwise contour has a negative area.
    const clockwise = area(merged) < 0;
    if (clockwise === hole) merged.reverse();
    contours.push(merged);
  }
  return contours;
}

// ---------------------------------------------------------------------------
// Binary: the TrueType tables, the sfnt and its WOFF wrapper.
// ---------------------------------------------------------------------------

/** A growing big-endian byte buffer. */
class Bytes {
  constructor() {
    this.parts = [];
  }
  u8(...values) {
    for (const v of values) this.parts.push(v & 0xff);
    return this;
  }
  u16(...values) {
    for (const v of values) this.parts.push((v >> 8) & 0xff, v & 0xff);
    return this;
  }
  i16(...values) {
    return this.u16(...values.map((v) => v & 0xffff));
  }
  u32(...values) {
    for (const v of values) this.parts.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
    return this;
  }
  tag(text) {
    return this.u8(...Buffer.from(text, "latin1"));
  }
  bytes(buffer) {
    for (const b of buffer) this.parts.push(b);
    return this;
  }
  pad() {
    while (this.parts.length % 4) this.parts.push(0);
    return this;
  }
  get length() {
    return this.parts.length;
  }
  buffer() {
    return Buffer.from(this.parts);
  }
}

/** The sum of a table's 32-bit words, as the sfnt checksum defines it. */
export function tableChecksum(buffer) {
  let sum = 0;
  for (let k = 0; k < buffer.length; k += 4) {
    const word = ((buffer[k] ?? 0) << 24) | ((buffer[k + 1] ?? 0) << 16) | ((buffer[k + 2] ?? 0) << 8) | (buffer[k + 3] ?? 0);
    sum = (sum + (word >>> 0)) >>> 0;
  }
  return sum;
}

/** One simple glyph: its bytes and its bounding box. */
function encodeGlyph(contours) {
  if (contours.length === 0) return { data: Buffer.alloc(0), box: null, points: 0 };
  const all = contours.flat();
  const box = [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))];
  const out = new Bytes().i16(contours.length, ...box);
  let end = -1;
  for (const contour of contours) {
    end += contour.length;
    out.u16(end);
  }
  out.u16(0); // no instructions
  const flags = [];
  const xs = new Bytes();
  const ys = new Bytes();
  let [px, py] = [0, 0];
  all.forEach(([x, y, on], index) => {
    let flag = on ? 0x01 : 0;
    if (index === 0) flag |= 0x40; // OVERLAP_SIMPLE
    for (const [delta, short, same, axis] of [
      [x - px, 0x02, 0x10, xs],
      [y - py, 0x04, 0x20, ys],
    ]) {
      if (delta === 0) flag |= same;
      else if (Math.abs(delta) < 256) {
        flag |= short | (delta > 0 ? same : 0);
        axis.u8(Math.abs(delta));
      } else axis.i16(delta);
    }
    flags.push(flag);
    [px, py] = [x, y];
  });
  out.u8(...flags).bytes(xs.parts).bytes(ys.parts).pad();
  return { data: out.buffer(), box, points: all.length };
}

/** A format 4 cmap subtable, one segment per run of consecutive code points and glyphs. */
function cmapFormat4(mapping) {
  const segments = [];
  for (const [codepoint, glyph] of mapping) {
    const last = segments.at(-1);
    if (last && codepoint === last.end + 1 && glyph === last.glyph + (codepoint - last.start)) last.end = codepoint;
    else segments.push({ start: codepoint, end: codepoint, glyph });
  }
  segments.push({ start: 0xffff, end: 0xffff, glyph: 0, delta: 1 });
  const count = segments.length;
  const searchRange = 2 * 2 ** Math.floor(Math.log2(count));
  const sub = new Bytes();
  sub.u16(4, 16 + 8 * count, 0, 2 * count, searchRange, Math.log2(searchRange / 2), 2 * count - searchRange);
  sub.u16(...segments.map((s) => s.end)).u16(0);
  sub.u16(...segments.map((s) => s.start));
  sub.u16(...segments.map((s) => (s.delta ?? s.glyph - s.start) & 0xffff));
  sub.u16(...segments.map(() => 0));
  return sub.buffer();
}

/** Every table of the font, by tag. */
function fontTables() {
  const names = Object.keys(ICONS);
  const glyphs = [encodeGlyph([]), ...names.map((name) => encodeGlyph(glyphContours(name)))];
  const boxes = glyphs.filter((g) => g.box).map((g) => g.box);
  const box = [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
  const codepoints = names.map((name) => CODEPOINTS[name]);

  const glyf = new Bytes();
  const loca = new Bytes();
  for (const glyph of glyphs) {
    loca.u32(glyf.length);
    glyf.bytes(glyph.data);
  }
  loca.u32(glyf.length);

  const head = new Bytes()
    .u32(0x00010000, 0x00010000, 0, 0x5f0f3cf5)
    .u16(0x0003, EM)
    .u32(0, 0, 0, 0) // created and modified: 0, so the bytes never change
    .i16(...box)
    .u16(0, 8)
    .i16(2, 1, 0);

  const hhea = new Bytes()
    .u32(0x00010000)
    .i16(EM, 0, 0)
    .u16(EM)
    .i16(box[0], EM - box[2], box[2], 1, 0, 0, 0, 0, 0, 0, 0)
    .u16(glyphs.length);

  const maxp = new Bytes()
    .u32(0x00010000)
    .u16(glyphs.length, Math.max(...glyphs.map((g) => g.points)), Math.max(...names.map((name) => glyphContours(name).length)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0);

  const hmtx = new Bytes();
  for (const glyph of glyphs) hmtx.u16(EM).i16(glyph.box ? glyph.box[0] : 0);

  const os2 = new Bytes()
    .u16(4)
    .i16(EM)
    .u16(400, 5, 0)
    .i16(650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0)
    .u8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    .u32(0, 1 << 28, 0, 0) // Unicode range bit 60: Private Use Area
    .tag("NONE")
    .u16(0x0040, Math.min(...codepoints), Math.max(...codepoints))
    .i16(EM, 0, 0)
    .u16(EM, 0)
    .u32(0, 0)
    .i16(0, 0)
    .u16(0, 0x20, 0);

  const cmapSub = cmapFormat4(codepoints.map((codepoint, index) => [codepoint, index + 1]).sort((a, b) => a[0] - b[0]));
  const cmap = new Bytes().u16(0, 2).u16(0, 3).u32(20).u16(3, 1).u32(20).bytes(cmapSub);

  const entries = Object.entries(NAMES).map(([id, text]) => [Number(id), Buffer.from(text, "utf16le").swap16()]);
  const name = new Bytes().u16(0, entries.length, 6 + 12 * entries.length);
  let offset = 0;
  for (const [id, text] of entries) {
    name.u16(3, 1, 0x0409, id, text.length, offset);
    offset += text.length;
  }
  for (const [, text] of entries) name.bytes(text);

  const post = new Bytes().u32(0x00030000, 0).i16(-100, 50).u32(0, 0, 0, 0, 0);

  return { "OS/2": os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name, post };
}

/**
 * The sfnt and its tables: [tag, bytes, checksum] in tag order, with the
 * `head` checksum adjustment already written in.
 */
function sfnt() {
  const tables = Object.entries(fontTables())
    .map(([tag, bytes]) => [tag, bytes.buffer()])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const count = tables.length;
  const searchRange = 16 * 2 ** Math.floor(Math.log2(count));
  const out = new Bytes().u32(0x00010000).u16(count, searchRange, Math.log2(searchRange / 16), count * 16 - searchRange);
  let offset = 12 + 16 * count;
  for (const [tag, data] of tables) {
    out.tag(tag).u32(tableChecksum(data), offset, data.length);
    offset += Math.ceil(data.length / 4) * 4;
  }
  for (const [, data] of tables) out.bytes(data).pad();
  const font = out.buffer();
  // Table checksums are taken first: the `head` checksum counts the adjustment as 0.
  const checksums = tables.map(([, data]) => tableChecksum(data));
  const adjustment = (0xb1b0afba - tableChecksum(font)) >>> 0;
  const head = tables.find(([tag]) => tag === "head")[1];
  head.writeUInt32BE(adjustment, 8);
  return { size: font.length, tables: tables.map(([tag, data], k) => [tag, data, checksums[k]]) };
}

/** The font as WOFF 1.0 bytes, every table stored uncompressed. */
export function iconFont() {
  const { size, tables } = sfnt();
  const header = 44 + 20 * tables.length;
  let offset = header;
  const directory = new Bytes();
  const body = new Bytes();
  for (const [tag, data, checksum] of tables) {
    directory.tag(tag).u32(offset, data.length, data.length, checksum);
    body.bytes(data).pad();
    offset = header + body.length;
  }
  const out = new Bytes().tag("wOFF").u32(0x00010000, header + body.length).u16(tables.length, 0).u32(size).u16(1, 0).u32(0, 0, 0, 0, 0);
  return Buffer.concat([out.buffer(), directory.buffer(), body.buffer()]);
}
