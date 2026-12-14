// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/** Covers the pure helpers of bin/doc-parity.mjs. Its whole run is covered by test/check.test.mjs. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bundleBlocks, declaredTokens, latestRelease } from "../bin/doc-parity.mjs";

describe("doc-parity bundleBlocks", () => {
  it("collects block names from .m3l-* selectors, stopping at attributes and pseudo-classes", () => {
    const css = ".m3l-callout { } .m3l-code-block[data-x] { } .m3l-button:hover, .m3l-nav > .m3l-badge { }";
    assert.deepEqual([...bundleBlocks(css)].sort(), ["badge", "button", "callout", "code-block", "nav"]);
  });

  it("does not report a BEM element on its own (the block rule carries the name)", () => {
    assert.equal(bundleBlocks(".m3l-callout__title { }").size, 0);
  });

  it("returns an empty set for no .m3l- class", () => {
    assert.equal(bundleBlocks(".other { }").size, 0);
  });
});

describe("doc-parity declaredTokens", () => {
  it("returns every custom property name declared", () => {
    assert.deepEqual([...declaredTokens(":root { --color-a: #fff; --space-1 :4px; }")].sort(), ["color-a", "space-1"]);
  });

  it("does not count var() uses", () => {
    assert.equal(declaredTokens(".x { color: var(--color-a); }").size, 0);
  });
});

describe("doc-parity latestRelease", () => {
  it("returns the first released version heading, skipping Unreleased", () => {
    const log = "# Changelog\n\n## [Unreleased]\n\n## [1.4.0] - 2026-01-01\n\n## [1.3.0] - 2025-12-01\n";
    assert.equal(latestRelease(log), "1.4.0");
  });

  it("returns null when nothing is released", () => {
    assert.equal(latestRelease("# Changelog\n\n## [Unreleased]\n"), null);
  });
});
