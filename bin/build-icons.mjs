#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Generates the icon glyph set under `source/icons/` from one geometry module
 * (`bin/lib/icon-geometry.mjs`): one SVG per glyph, `icons.json`, the
 * manifest a consumer reads, and `m3l-icons.woff`, the icon font a VS Code
 * product icon theme needs (`bin/lib/icon-font.mjs`).
 *
 *   node bin/build-icons.mjs          write every file
 *   node bin/build-icons.mjs --check  fail if a file is stale, missing or not in the set
 *
 * Every output is deterministic, the font included, so `--check` compares
 * byte for byte. After
 * writing, run `node bin/build-design-tokens.mjs`, because `SHA256SUMS` covers
 * everything under `source/`.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { iconFont } from "./lib/icon-font.mjs";
import { FONT, ICONS, iconManifest, iconSvg } from "./lib/icon-geometry.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ICON_DIR = path.join(root, "source/icons");

/** Hand-written files that live beside the generated ones. */
const KEEP = new Set(["README.md"]);

/** Every generated file, as [name, bytes], in set order. */
export function iconFiles() {
  return [...Object.keys(ICONS).map((name) => [`${name}.svg`, Buffer.from(iconSvg(name), "utf8")]), ["icons.json", Buffer.from(iconManifest(), "utf8")], [FONT.file, iconFont()]];
}

/** Write the set into `dir`. Returns the names written. */
export async function build(dir = ICON_DIR) {
  await mkdir(dir, { recursive: true });
  const written = [];
  for (const [name, content] of iconFiles()) {
    await writeFile(path.join(dir, name), content);
    written.push(name);
  }
  return written;
}

/**
 * Compare `dir` with what `build` would write. Returns the problems, one line
 * each; an empty list means the set is current. A file in `dir` that the
 * build does not make is a problem too, so a renamed glyph cannot leave its
 * old file behind.
 */
export async function check(dir = ICON_DIR) {
  const problems = [];
  const expected = new Map(iconFiles());
  for (const [name, content] of expected) {
    let existing = null;
    try {
      existing = await readFile(path.join(dir, name));
    } catch (cause) {
      if (cause.code !== "ENOENT") throw cause;
    }
    if (existing === null) problems.push(`${name} is missing`);
    else if (!existing.equals(content)) problems.push(`${name} is out of date`);
  }
  let present = [];
  try {
    present = await readdir(dir);
  } catch (cause) {
    if (cause.code !== "ENOENT") throw cause;
  }
  for (const name of present) {
    if (!expected.has(name) && !KEEP.has(name)) problems.push(`${name} is not in the set`);
  }
  return problems;
}

export async function main(args) {
  const unknown = args.filter((arg) => arg !== "--check");
  if (unknown.length > 0) {
    console.error(`unknown option ${unknown.join(", ")} (use --check or nothing)`);
    return 2;
  }
  const shown = path.relative(root, ICON_DIR);
  if (args.includes("--check")) {
    const problems = await check();
    for (const problem of problems) console.error(`fail  ${shown}/${problem} -- run \`node bin/build-icons.mjs\` and commit the result`);
    if (problems.length > 0) return 1;
    console.log(`  ok  ${shown} is current`);
    return 0;
  }
  for (const name of await build()) console.log(`wrote ${shown}/${name}`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
