// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Geometry of the m3l-design icon glyphs, as SVG strings. Nothing here reads a
 * file or a token, so this module is pure: `bin/build-icons.mjs` writes what
 * it returns, and the tests compare it with the committed files.
 *
 * Every glyph is drawn on one grid, the one the four Callout status glyphs
 * already used, so moving them into the set changes no pixel:
 *
 * - a 20 by 20 viewBox;
 * - one stroke weight of 2, round caps and round joins, no fill;
 * - `currentColor` only, so the component or the theme picks the colour;
 * - every point of a stroke's centre line inside the live area, 2 to 18 on
 *   both axes, so the stroke itself never leaves the 1 to 19 box.
 *
 * A glyph is a list of elements, each a tag name and its attributes. The same
 * body serves the standalone file and the inline markup a page pastes.
 */

/** The grid every glyph is drawn on. */
export const GRID = Object.freeze({ size: 20, stroke: 2, live: [2, 18] });

/** The groups the set is split into, in the order the docs list them. */
export const GROUPS = Object.freeze({
  status: "Status: the Callout, Badge and Input glyphs. One distinct shape per status.",
  files: "Files: the base glyphs a file icon theme needs.",
  kinds: "File kinds: the file glyph with a mark for what the file holds.",
  workbench: "Workbench: the VS Code interface glyphs a product icon theme replaces, each named by its codicon ID.",
});

const circle = (cx, cy, r) => ["circle", { cx, cy, r }];
const path = (d) => ["path", { d }];
const PAGE = path("M4 2h8l4 4v12H4Z");
const FOLD = path("M12 2v4h4");

/**
 * The glyphs, by file name. `title` names what the glyph shows, for the docs
 * and a consumer's manifest. The status bodies are byte for byte the markup
 * the Callout README and the docs kit have shipped since v1.
 */
export const ICONS = Object.freeze({
  info: { group: "status", title: "Information", body: [circle(10, 10, 8), path("M10 9v5M10 6.5v.01")] },
  success: { group: "status", title: "Success", body: [circle(10, 10, 8), path("M6.5 10.5 9 13l4.5-5.5")] },
  warning: { group: "status", title: "Warning", body: [path("M10 2.5 18 17H2Z"), path("M10 8v3.5M10 14.5v.01")] },
  danger: { group: "status", title: "Danger", body: [path("M7 2h6l5 5v6l-5 5H7l-5-5V7Z"), path("m7.5 7.5 5 5m0-5-5 5")] },
  file: { group: "files", title: "File", body: [PAGE, FOLD] },
  folder: { group: "files", title: "Folder", body: [path("M2 4h6l2 2h8v10H2Z")] },
  "folder-open": { group: "files", title: "Open folder", body: [path("M2 16V4h6l2 2h6v3"), path("M2 16 5 9h13l-3 7Z")] },
  "folder-root": { group: "files", title: "Root folder", body: [path("M2 4h6l2 2h8v10H2Z"), path("m7 13 3-3 3 3")] },
  "folder-root-open": { group: "files", title: "Open root folder", body: [path("M2 16V4h6l2 2h6v3"), path("M2 16 5 9h13l-3 7Z"), path("m8 14 2-2 2 2")] },
  "file-code": { group: "kinds", title: "Code", body: [PAGE, FOLD, path("M8.5 9.5 6.5 12l2 2.5"), path("m11.5 9.5 2 2.5-2 2.5")] },
  "file-markup": { group: "kinds", title: "Markup", body: [PAGE, FOLD, path("M9 9.5 7 12l2 2.5"), path("m13 9-2 6")] },
  "file-data": { group: "kinds", title: "Data", body: [PAGE, FOLD, path("M7 10h.01M7 14h.01"), path("M10 10h3M10 14h3")] },
  "file-docs": { group: "kinds", title: "Documentation", body: [PAGE, FOLD, path("M7 10h6M7 14h4")] },
  "file-image": { group: "kinds", title: "Image", body: [PAGE, FOLD, path("m7 15 3-4 3 4"), path("M8 9v.01")] },
  "file-config": { group: "kinds", title: "Configuration", body: [PAGE, FOLD, circle(10, 12, 2), path("M10 8.5v.01M10 15.5v.01M6.5 12h.01M13.5 12h.01")] },
  "file-lock": { group: "kinds", title: "Lock file", body: [PAGE, FOLD, path("M7 13h6v3H7Z"), path("M8.5 13v-3h3v3")] },
  "file-test": { group: "kinds", title: "Test", body: [PAGE, FOLD, path("M7 12.5 9 14.5l4-5")] },
  "file-archive": { group: "kinds", title: "Archive", body: [PAGE, FOLD, path("m10 8 1 1-1 1 1 1"), path("M9 13.5h2v2H9Z")] },
  // Workbench glyphs. Each name is a codicon ID from the VS Code product icon
  // reference, so a product icon theme can map the glyph to that ID as it is.
  files: { group: "workbench", title: "Explorer", body: [path("M2 6h7l3 3v9H2Z"), path("M9 6v3h3"), path("M6 6V2h6l5 5v8h-5")] },
  search: { group: "workbench", title: "Search", body: [circle(8.5, 8.5, 5.5), path("m12.5 12.5 5 5")] },
  "source-control": { group: "workbench", title: "Source control", body: [circle(6, 4, 2), circle(6, 16, 2), circle(14, 6, 2), path("M6 6v8"), path("M14 8v1a4 4 0 0 1-4 4H6")] },
  "debug-alt": { group: "workbench", title: "Run and debug", body: [path("M3 3l8 5-8 5Z"), circle(13.5, 14, 3), path("M9 14h1.5M16.5 14H18")] },
  extensions: { group: "workbench", title: "Extensions", body: [path("M3 3h5v5H3Z"), path("M3 12h5v5H3Z"), path("M12 12h5v5h-5Z"), path("M13 2h5v5h-5Z")] },
  account: { group: "workbench", title: "Account", body: [circle(10, 7, 3.5), path("M4 17a6 6 0 0 1 12 0")] },
  "settings-gear": {
    group: "workbench",
    title: "Settings",
    body: [circle(10, 10, 5.5), circle(10, 10, 2), path("M10 2v2.5M10 15.5V18M2 10h2.5M15.5 10H18"), path("m4.34 4.34 1.77 1.77m7.78 7.78 1.77 1.77M4.34 15.66l1.77-1.77m7.78-7.78 1.77-1.77")],
  },
  add: { group: "workbench", title: "Add", body: [path("M10 4v12M4 10h12")] },
  close: { group: "workbench", title: "Close", body: [path("m5 5 10 10m0-10L5 15")] },
  ellipsis: { group: "workbench", title: "More actions", body: [path("M5 10h.01M10 10h.01M15 10h.01")] },
  "chevron-right": { group: "workbench", title: "Chevron right", body: [path("m8 5 5 5-5 5")] },
  "chevron-down": { group: "workbench", title: "Chevron down", body: [path("m5 8 5 5 5-5")] },
  "chevron-left": { group: "workbench", title: "Chevron left", body: [path("m12 5-5 5 5 5")] },
  "chevron-up": { group: "workbench", title: "Chevron up", body: [path("m5 12 5-5 5 5")] },
  refresh: { group: "workbench", title: "Refresh", body: [path("M16 10a6 6 0 1 1-1.76-4.24"), path("M15 2v4h-4")] },
  "collapse-all": { group: "workbench", title: "Collapse all", body: [path("M6 2h12v12"), path("M2 6h12v12H2Z"), path("M5 12h6")] },
  filter: { group: "workbench", title: "Filter", body: [path("M2 4h16l-6 7v6l-4-2v-4Z")] },
  check: { group: "workbench", title: "Check", body: [path("m4 10.5 4 4 8-9")] },
  "new-file": { group: "workbench", title: "New file", body: [path("M10 18H4V2h7l4 4v4"), path("M11 2v4h4"), path("M15 12v6M12 15h6")] },
  "new-folder": { group: "workbench", title: "New folder", body: [path("M10 16H2V4h6l2 2h8v4"), path("M15 12v6M12 15h6")] },
});

/**
 * The font file and the code point of each glyph in it. The code points sit in
 * the Unicode Private Use Area, from U+E000, so no text ever renders as a
 * glyph by accident. They are listed by hand, not counted from the set order,
 * because a product icon theme stores them: a glyph keeps its code point for
 * good, and a new glyph takes the next free one.
 */
export const FONT = Object.freeze({ family: "m3l-icons", file: "m3l-icons.woff" });

export const CODEPOINTS = Object.freeze({
  info: 0xe000,
  success: 0xe001,
  warning: 0xe002,
  danger: 0xe003,
  file: 0xe004,
  folder: 0xe005,
  "folder-open": 0xe006,
  "folder-root": 0xe007,
  "folder-root-open": 0xe008,
  "file-code": 0xe009,
  "file-markup": 0xe00a,
  "file-data": 0xe00b,
  "file-docs": 0xe00c,
  "file-image": 0xe00d,
  "file-config": 0xe00e,
  "file-lock": 0xe00f,
  "file-test": 0xe010,
  "file-archive": 0xe011,
  files: 0xe012,
  search: 0xe013,
  "source-control": 0xe014,
  "debug-alt": 0xe015,
  extensions: 0xe016,
  account: 0xe017,
  "settings-gear": 0xe018,
  add: 0xe019,
  close: 0xe01a,
  ellipsis: 0xe01b,
  "chevron-right": 0xe01c,
  "chevron-down": 0xe01d,
  "chevron-left": 0xe01e,
  "chevron-up": 0xe01f,
  refresh: 0xe020,
  "collapse-all": 0xe021,
  filter: 0xe022,
  check: 0xe023,
  "new-file": 0xe024,
  "new-folder": 0xe025,
});

const element = ([tag, attrs]) =>
  `<${tag} ${Object.entries(attrs)
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ")}/>`;

/** The inner markup of a glyph: its elements, with no `<svg>` around them. */
export function iconBody(name) {
  const icon = ICONS[name];
  if (!icon) throw new Error(`no icon named ${JSON.stringify(name)}`);
  return icon.body.map(element).join("");
}

/**
 * The markup a page pastes inline: the `m3l-icon` class carries the stroke
 * from `bundle.css`, and the glyph is decorative because a text label next to
 * it always says the same thing.
 */
export function iconInline(name) {
  return `<svg class="m3l-icon" viewBox="0 0 ${GRID.size} ${GRID.size}" aria-hidden="true">${iconBody(name)}</svg>`;
}

/**
 * The standalone file. It carries the stroke as presentation attributes, so
 * it draws the same with no stylesheet, as an `<img>` or in an editor theme.
 */
export function iconSvg(name) {
  const { size, stroke } = GRID;
  return [
    // REUSE-IgnoreStart -- the two lines below are the SPDX tag of each generated file; it matches this file's own
    "<!-- SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l -->",
    "<!-- SPDX-License-Identifier: MIT -->",
    // REUSE-IgnoreEnd
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconBody(name)}</svg>`,
    "",
  ].join("\n");
}

/** A code point as the manifest writes it: upper-case hex, four digits or more, no prefix. */
export const codepointHex = (codepoint) => codepoint.toString(16).toUpperCase().padStart(4, "0");

/**
 * The manifest a consumer reads to find a glyph: name, group, title, file and
 * code point in the font, in set order, plus the font's family and file.
 */
export function iconManifest() {
  return `${JSON.stringify(
    {
      grid: GRID,
      font: FONT,
      icons: Object.entries(ICONS).map(([name, { group, title }]) => ({ name, group, title, file: `${name}.svg`, codepoint: codepointHex(CODEPOINTS[name]) })),
    },
    null,
    2,
  )}\n`;
}

/**
 * Every coordinate of a glyph's centre lines, as absolute [x, y] points. It
 * follows the path commands the set uses (M, L, H, V, A, Z and their relative
 * forms) and adds a circle's four extreme points, so a test can hold every
 * glyph inside the live area. An arc must be circular and unrotated; it adds
 * its end point and each extreme point of its circle that it passes through.
 * An unknown command throws rather than pass.
 */
export function iconPoints(name) {
  const points = [];
  for (const [tag, attrs] of ICONS[name].body) {
    if (tag === "circle") {
      const { cx, cy, r } = attrs;
      points.push([cx - r, cy], [cx + r, cy], [cx, cy - r], [cx, cy + r]);
      continue;
    }
    const tokens = attrs.d.match(/[A-Za-z]|-?\d*\.?\d+/g);
    let x = 0;
    let y = 0;
    let start = [0, 0];
    let command = "";
    let i = 0;
    const next = () => Number(tokens[i++]);
    while (i < tokens.length) {
      if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++];
      const relative = command === command.toLowerCase();
      switch (command.toUpperCase()) {
        case "M":
        case "L": {
          const dx = next();
          const dy = next();
          x = relative ? x + dx : dx;
          y = relative ? y + dy : dy;
          if (command.toUpperCase() === "M") {
            start = [x, y];
            // Pairs after a moveto are linetos, as SVG defines.
            command = relative ? "l" : "L";
          }
          break;
        }
        case "H": {
          const v = next();
          x = relative ? x + v : v;
          break;
        }
        case "V": {
          const v = next();
          y = relative ? y + v : v;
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
          x = relative ? x + dx : dx;
          y = relative ? y + dy : dy;
          // The centre, from the SVG endpoint parameterisation with rx = ry and no rotation.
          const [mx, my] = [(x0 - x) / 2, (y0 - y) / 2];
          const half = Math.hypot(mx, my);
          const reach = Math.sqrt(Math.max(0, r * r - half * half)) / half;
          const sign = large === sweep ? -1 : 1;
          const [cx, cy] = [(x0 + x) / 2 + sign * reach * my, (y0 + y) / 2 - sign * reach * mx];
          const radius = Math.max(r, half);
          // Add each extreme point of the circle that the arc passes through.
          const angle = (px, py) => Math.atan2(py - cy, px - cx);
          const turn = 2 * Math.PI;
          const from = angle(x0, y0);
          const span = (((sweep ? angle(x, y) - from : from - angle(x, y)) % turn) + turn) % turn;
          for (const k of [0, 1, 2, 3]) {
            const at = (k * Math.PI) / 2;
            const travelled = (((sweep ? at - from : from - at) % turn) + turn) % turn;
            if (travelled > span) continue;
            points.push([Math.round((cx + radius * Math.cos(at)) * 100) / 100, Math.round((cy + radius * Math.sin(at)) * 100) / 100]);
          }
          points.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
          continue;
        }
        case "Z":
          [x, y] = start;
          break;
        default:
          throw new Error(`icon ${name}: path command ${command} is not supported`);
      }
      points.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    }
  }
  return points;
}
