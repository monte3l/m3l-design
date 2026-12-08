// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Covers `lib/highlight.mjs` and the `highlight` option of `renderMarkdown`:
 * a highlighter's tokens become class names and one stylesheet, never inline
 * styles, and output that does not spell out the code is refused.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HighlightError,
  buildHighlightCss,
  highlightClass,
  renderHighlighted,
} from "../../source/docs-kit/lib/highlight.mjs";
import { MarkdownError, renderMarkdown } from "../../source/docs-kit/lib/markdown.mjs";

const KW = { light: "#065da0", dark: "#8ec5ff" };
const STR = { light: "#086d31", dark: "#7fd69a" };

describe("highlightClass", () => {
  it("depends only on the colour pair", () => {
    assert.equal(highlightClass("#000000", "#ffffff"), highlightClass("#000000", "#ffffff"));
    assert.notEqual(highlightClass("#000000", "#ffffff"), highlightClass("#ffffff", "#000000"));
    assert.match(highlightClass("#000000", "#ffffff"), /^m3l-hl-[0-9a-f]{10}$/);
  });
});

describe("renderHighlighted", () => {
  it("wraps coloured tokens in a class, escapes text and keeps uncoloured tokens bare", () => {
    const pairs = new Map();
    const html = renderHighlighted(
      'echo "<a>"\nexit',
      [
        [
          { text: "echo", ...KW },
          { text: " ", light: null, dark: null },
          { text: '"<a>"', ...STR },
        ],
        [{ text: "exit", ...KW }],
      ],
      pairs,
    );
    const kw = highlightClass(KW.light, KW.dark);
    const str = highlightClass(STR.light, STR.dark);
    assert.equal(
      html,
      `<span class="${kw}">echo</span> <span class="${str}">&quot;&lt;a&gt;&quot;</span>\n<span class="${kw}">exit</span>`,
    );
    assert.deepEqual([...pairs.keys()].sort(), [kw, str].sort());
    assert.doesNotMatch(html, /style=/);
  });

  it("lower-cases colours and accepts an alpha channel", () => {
    const pairs = new Map();
    renderHighlighted("x", [[{ text: "x", light: "#AABBCC", dark: "#11223344" }]], pairs);
    assert.deepEqual([...pairs.values()], [{ light: "#aabbcc", dark: "#11223344" }]);
  });

  for (const [name, lines, re] of [
    ["a non-array result", "nope", /array of lines/],
    ["the wrong line count", [[{ text: "a" }]], /1 line\(s\) for a block of 2/],
    ["a line that is not an array", [[{ text: "a" }], "b"], /line 2 must be an array/],
    ["a token without text", [[{ text: "a" }], [{}]], /needs a "text" string/],
    ["a bad colour", [[{ text: "a", light: "red", dark: "#000000" }], [{ text: "b" }]], /"light" must be a colour/],
    ["only one colour", [[{ text: "a", light: "#000000" }], [{ text: "b" }]], /"dark" must be a colour/],
    ["dropped text", [[{ text: "a" }], [{ text: "" }]], /line 2: the tokens do not spell out the code/],
  ]) {
    it(`refuses ${name}`, () => {
      assert.throws(() => renderHighlighted("a\nb", lines, new Map()), (error) => {
        assert.ok(error instanceof HighlightError);
        assert.match(error.message, re);
        return true;
      });
    });
  }
});

describe("buildHighlightCss", () => {
  it("writes light rules, then dark rules for the OS preference and for the theme switch, in class order", () => {
    const pairs = new Map([
      [highlightClass(STR.light, STR.dark), STR],
      [highlightClass(KW.light, KW.dark), KW],
    ]);
    const css = buildHighlightCss(pairs);
    const [first, second] = [...pairs.keys()].sort();
    assert.ok(css.indexOf(`.${first} {`) < css.indexOf(`.${second} {`));
    assert.match(css, new RegExp(`^\\.${highlightClass(KW.light, KW.dark)} \\{ color: ${KW.light}; \\}$`, "m"));
    assert.match(
      css,
      /@media \(prefers-color-scheme: dark\) \{\n {2}:root:not\(\[data-theme="light"\]\) \.m3l-hl-/,
    );
    assert.match(
      css,
      new RegExp(`^:root\\[data-theme="dark"\\] \\.${highlightClass(KW.light, KW.dark)} \\{ color: ${KW.dark}; \\}$`, "m"),
    );
  });

  it("writes only the header for a site with no coloured token", () => {
    assert.equal(buildHighlightCss(new Map()).split("\n").filter(Boolean).length, 1);
  });
});

describe("renderMarkdown with a highlighter", () => {
  const source = ["```js", "let x", "```", "", "```", "plain", "```", ""].join("\n");

  it("passes the language, highlights what it returns and leaves undefined blocks plain", () => {
    const seen = [];
    const colorPairs = new Map();
    const { html } = renderMarkdown(source, {
      colorPairs,
      highlight: (code, lang) => {
        seen.push([code, lang]);
        return lang === "js" ? [[{ text: "let", ...KW }, { text: " x" }]] : undefined;
      },
    });
    assert.deepEqual(seen, [
      ["let x", "js"],
      ["plain", "text"],
    ]);
    assert.ok(html.includes(`<code class="code"><span class="${highlightClass(KW.light, KW.dark)}">let</span> x</code>`));
    assert.ok(html.includes('<code class="code">plain</code>'));
    assert.equal(colorPairs.size, 1);
  });

  it("turns a bad highlighter result into a MarkdownError naming the block", () => {
    assert.throws(
      () => renderMarkdown(source, { highlight: () => [[{ text: "nope" }]] }),
      (error) => error instanceof MarkdownError && /code block \(js\): line 1: the tokens/.test(error.message),
    );
  });

  it("lets a highlighter's own error through unchanged", () => {
    const boom = new TypeError("boom");
    assert.throws(
      () =>
        renderMarkdown(source, {
          highlight: () => {
            throw boom;
          },
        }),
      (error) => error === boom,
    );
  });
});
