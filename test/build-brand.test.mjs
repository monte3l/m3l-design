// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Checks the committed brand pack: every SVG is accessible and carries its
 * licence tag, no ids collide inside a file, the colours are the design
 * tokens, and the generated text files match what the build would write.
 *
 * Run with `node --test`.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = path.join(root, "source/brand");
const svgs = ["logo", "favicon", "social"].flatMap((dir) =>
  readdirSync(path.join(brand, dir))
    .filter((name) => name.endsWith(".svg"))
    .map((name) => `${dir}/${name}`),
);

describe("brand pack", () => {
  it("has the nine logo files", () => {
    const logos = svgs.filter((file) => file.startsWith("logo/"));
    assert.equal(logos.length, 9);
  });

  for (const file of svgs) {
    describe(file, () => {
      const text = readFileSync(path.join(brand, file), "utf8");

      it("is named, tagged and labelled", () => {
        assert.ok(text.includes(`SPDX-License-${"Identifier"}: LicenseRef-MONTE3L-Brand`));
        assert.match(text, /<svg [^>]*role="img"[^>]*aria-labelledby="([\w-]+)-t"/);
        const labelledby = text.match(/aria-labelledby="([\w-]+)"/)[1];
        assert.match(text, new RegExp(`<title id="${labelledby}">`));
      });

      it("has no duplicate id", () => {
        const ids = [...text.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length);
      });

      it("uses only token colours, currentColor or black", () => {
        const allowed = new Set([
          "#1a1617", "#692746", "#fefcfd", "#554d50", "#faf5f7", "#d1789e", "#120e10", "#000", "#fff", "#000000",
        ]);
        for (const [hex] of text.matchAll(/#[0-9a-fA-F]{3,6}\b/g)) {
          if (/^#[0-9a-f]{6}$/.test(hex) || hex.length === 4) assert.ok(allowed.has(hex), `${file}: ${hex} is not a token colour`);
        }
      });
    });
  }

  it("ships every raster the manifest and docs name", () => {
    const manifest = JSON.parse(readFileSync(path.join(brand, "favicon/site.webmanifest"), "utf8"));
    for (const icon of manifest.icons) assert.ok(existsSync(path.join(brand, "favicon", icon.src)), icon.src);
    for (const file of ["favicon/favicon.ico", "favicon/apple-touch-icon.png", "github/avatar.png", "social/social-preview.png", "social/og-image.png"]) {
      assert.ok(existsSync(path.join(brand, file)), file);
    }
  });

  it("favicon.ico holds the 16, 32 and 48 px frames", () => {
    const ico = readFileSync(path.join(brand, "favicon/favicon.ico"));
    assert.equal(ico.readUInt16LE(2), 1, "type is icon");
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => ico.readUInt8(6 + i * 16));
    assert.deepEqual(sizes, [16, 32, 48]);
  });

  describe("raster stamp", () => {
    const build = path.join(root, "bin/build-brand.mjs");
    const run = (stamp) => spawnSync(process.execPath, [build, "--check", "--stamp", stamp], { encoding: "utf8" });

    it("fails when the digest differs from the rasters' inputs", () => {
      const dir = mkdtempSync(path.join(tmpdir(), "m3l-stamp-"));
      try {
        writeFileSync(path.join(dir, "stamp"), `${"0".repeat(64)}\n`);
        const result = run(path.join(dir, "stamp"));
        assert.equal(result.status, 1, result.stdout + result.stderr);
        assert.match(result.stderr, /PNG and ICO files are stale \(a different /);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it("fails when the stamp file is missing", () => {
      const result = run(path.join(tmpdir(), "m3l-no-such-stamp"));
      assert.equal(result.status, 1, result.stdout + result.stderr);
      assert.match(result.stderr, /stale \(no /);
    });

    it("passes with the committed stamp", () => {
      const result = run(path.join(root, "bin/brand-rasters.sha256"));
      assert.equal(result.status, 0, result.stdout + result.stderr);
    });
  });

  describe("avatars", () => {
    const avatars = path.join(root, "avatars");
    for (const name of ["enri3l", "giulmonte"]) {
      it(`${name} is an accessible SVG with a license tag, and has both PNG sizes`, () => {
        const text = readFileSync(path.join(avatars, `${name}.svg`), "utf8");
        assert.ok(text.includes(`SPDX-License-${"Identifier"}: LicenseRef-MONTE3L-Brand`));
        assert.match(text, new RegExp(`<title id="[\\w-]+">${name}</title>`));
        for (const size of [1024, 500]) {
          const png = readFileSync(path.join(avatars, `${name}-${size}.png`));
          assert.equal(png.readUInt32BE(16), size, `${name}-${size}.png width`);
          assert.equal(png.readUInt32BE(20), size, `${name}-${size}.png height`);
        }
      });
    }

    it("have swapped palettes, so neither is the default", () => {
      const grounds = ["enri3l", "giulmonte"].map((name) => readFileSync(path.join(avatars, `${name}.svg`), "utf8").match(/<rect [^>]*fill="(#[0-9a-f]{6})"/)[1]);
      assert.notEqual(grounds[0], grounds[1]);
    });
  });

  describe("GitHub App avatars", () => {
    const apps = path.join(root, "avatars/apps");
    const names = ["release", "sync", "env-janitor", "audit", "planning"];
    for (const name of names) {
      it(`monte3l-${name} is an accessible SVG with a license tag and a 500 px PNG`, () => {
        const text = readFileSync(path.join(apps, `${name}.svg`), "utf8");
        assert.ok(text.includes(`SPDX-License-${"Identifier"}: LicenseRef-MONTE3L-Brand`));
        assert.match(text, new RegExp(`<title id="[\\w-]+">monte3l-${name}</title>`));
        const png = readFileSync(path.join(apps, `${name}-500.png`));
        assert.equal(png.readUInt32BE(16), 500);
        assert.equal(png.readUInt32BE(20), 500);
      });
    }

    it("differ from one another, so no two Apps share an emblem", () => {
      const emblems = names.map((name) => readFileSync(path.join(apps, `${name}.svg`), "utf8").match(/<g transform="translate\(500 565\)[\s\S]*<\/g>\n<\/svg>/)?.[0]);
      assert.ok(emblems.every(Boolean));
      assert.equal(new Set(emblems).size, names.length);
    });
  });

  describe("Slack app icon", () => {
    const text = readFileSync(path.join(root, "avatars/slack/alerts.svg"), "utf8");
    const emblem = (svg) => svg.match(/<g transform="translate\(500 565\)[\s\S]*<\/g>\n<\/svg>/)?.[0];

    it("is an accessible SVG with a license tag and a square PNG within Slack's 512 to 2000 px", () => {
      assert.ok(text.includes(`SPDX-License-${"Identifier"}: LicenseRef-MONTE3L-Brand`));
      assert.match(text, /<title id="[\w-]+">monte3l-alerts<\/title>/);
      const png = readFileSync(path.join(root, "avatars/slack/alerts-1024.png"));
      assert.equal(png.readUInt32BE(16), 1024);
      assert.equal(png.readUInt32BE(20), 1024);
    });

    it("shares the GitHub Apps' ground and peak, and none of their emblems", () => {
      const frame = (svg) => svg.match(/<rect [\s\S]*?(?=<g )/)?.[0];
      assert.ok(emblem(text));
      for (const name of ["release", "sync", "env-janitor", "audit", "planning"]) {
        const app = readFileSync(path.join(root, "avatars/apps", `${name}.svg`), "utf8");
        assert.equal(frame(text), frame(app), name);
        assert.notEqual(emblem(text), emblem(app), name);
      }
    });

    it("fills the square to its corners, because Slack rounds them itself", () => {
      assert.match(text, /<rect width="1000" height="1000" fill="#[0-9a-f]{6}"\/>/);
    });

    it("sits on the background color the README gives for the Slack settings page", () => {
      const ground = text.match(/<rect [^>]*fill="(#[0-9a-f]{6})"/)[1];
      const readme = readFileSync(path.join(root, "avatars/README.md"), "utf8");
      assert.ok(readme.includes(`| Background color | \`${ground}\``), ground);
    });
  });

  it("is up to date with the build", () => {
    execFileSync(process.execPath, [path.join(root, "bin/build-brand.mjs"), "--check"], { stdio: "pipe" });
  });
});
