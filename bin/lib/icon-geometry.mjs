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

/** The manifest a consumer reads to find a glyph: name, group, title and file, in set order. */
export function iconManifest() {
  return `${JSON.stringify(
    {
      grid: GRID,
      icons: Object.entries(ICONS).map(([name, { group, title }]) => ({ name, group, title, file: `${name}.svg` })),
    },
    null,
    2,
  )}\n`;
}

/**
 * Every coordinate of a glyph's centre lines, as absolute [x, y] points. It
 * follows the path commands the set uses (M, L, H, V, Z and their relative
 * forms) and adds a circle's four extreme points, so a test can hold every
 * glyph inside the live area. An unknown command throws rather than pass.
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
