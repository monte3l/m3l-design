// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Property-based fuzz tests with fast-check, over the code that reads text a
 * pull request author or a consumer controls:
 *   - `check-payload-commits.mjs`, which parses commit messages and paths from
 *     a pull request and writes them into workflow commands;
 *   - the docs kit's Markdown renderer, which every consumer runs on its own
 *     pages.
 * The seeded tests in `test/docs-kit/*.property.test.mjs` need no library and
 * run on every Node lane. These add shrinking, so a failure is reported as its
 * smallest input. fast-check is the one library OpenSSF Scorecard's Fuzzing
 * check recognizes for JavaScript, and it looks only in `.js` files, which is
 * why this file is not `.mjs` and why it lives next to its lockfile.
 *
 * The file name does not match `node --test`'s default patterns on purpose:
 * the root `node --test` must pass without installing anything. Run it with
 *   npm ci --ignore-scripts --prefix tools/fuzz
 *   node --test tools/fuzz/properties.js
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as fc from "fast-check";
import {
  escapeCommandData,
  isBreaking,
  isReleasable,
  parseCommits,
  parseNameStatus,
  payloadProblems,
} from "../../bin/check-payload-commits.mjs";
import { MarkdownError, renderMarkdown, slugifyHeading } from "../../source/docs-kit/lib/markdown.mjs";

const RUNS = { numRuns: 500 };

/** Text that git can hold in a commit message: no record or unit separator. */
const messageText = fc.string({ unit: "grapheme", maxLength: 80 }).filter((s) => !s.includes("\x1e") && !s.includes("\x1f"));

/** Markdown's own special characters, which reach parser branches random Unicode rarely does. */
const markdownish = fc.string({
  unit: fc.constantFrom("`", "*", "_", "[", "]", "(", ")", "#", ">", "-", "!", "^", "|", ":", "~", " ", "\n", "a", "1", "."),
  maxLength: 80,
});

/** Undoes `escapeCommandData`, the way the Actions runner decodes command data. */
function unescapeCommandData(text) {
  return text.replace(/%0D/g, "\r").replace(/%0A/g, "\n").replace(/%25/g, "%");
}

describe("escapeCommandData: no line break survives, and nothing is lost", () => {
  it("never emits CR or LF, and the runner's decoding gives the input back", async () => {
    await fc.assert(
      fc.property(fc.string({ unit: "binary", maxLength: 120 }), (text) => {
        const escaped = escapeCommandData(text);
        assert.ok(!/[\r\n]/.test(escaped), "a CR or LF would end the workflow command early");
        assert.equal(unescapeCommandData(escaped), text);
      }),
      RUNS,
    );
  });
});

describe("parseCommits: reads back what git log writes", () => {
  it("returns each commit's trimmed subject and its body, in order", async () => {
    await fc.assert(
      fc.property(fc.array(fc.record({ subject: messageText, body: messageText }), { maxLength: 6 }), (commits) => {
        const out = commits.map((c) => `\x1e${c.subject}\x1f${c.body}`).join("");
        const kept = commits.filter((c) => `${c.subject}\x1f${c.body}`.trim());
        assert.deepEqual(
          parseCommits(out),
          kept.map((c) => ({ subject: c.subject.trim(), body: c.body })),
        );
      }),
      RUNS,
    );
  });
});

describe("parseNameStatus: reads back what git diff writes", () => {
  it("returns each line's status and paths", async () => {
    const path = fc.string({ unit: "grapheme", minLength: 1, maxLength: 30 }).filter((s) => !/[\t\n]/.test(s));
    const line = fc.record({ status: fc.constantFrom("A", "M", "D", "R100", "C075"), paths: fc.array(path, { minLength: 1, maxLength: 2 }) });
    await fc.assert(
      fc.property(fc.array(line, { maxLength: 8 }), (lines) => {
        const out = lines.map((l) => [l.status, ...l.paths].join("\t")).join("\n");
        assert.deepEqual(parseNameStatus(out), lines.map((l) => ({ status: l.status, paths: l.paths })));
      }),
      RUNS,
    );
  });
});

describe("payloadProblems: total over arbitrary pull requests", () => {
  const path = fc.oneof(
    fc.constantFrom("tokens.css", "SHA256SUMS", "README.md"),
    fc.string({ maxLength: 20 }).map((s) => `source/${s}`),
    fc.string({ maxLength: 20 }),
  );
  const file = fc.record({ status: fc.constantFrom("A", "M", "D", "R100"), paths: fc.array(path, { minLength: 1, maxLength: 2 }) });
  const subject = fc.oneof(messageText, fc.tuple(fc.constantFrom("feat", "fix", "docs", "chore", "feat!", "fix(x)!"), messageText).map(([t, s]) => `${t}: ${s}`));
  const commit = fc.record(
    { subject, body: messageText, sha: fc.stringMatching(/^[0-9a-f]{40}$/), files: fc.array(file, { maxLength: 3 }) },
    { requiredKeys: ["subject", "body"] },
  );

  it("never throws, returns only strings, and passes a pull request that leaves the payload alone with no feat or fix", async () => {
    await fc.assert(
      fc.property(fc.array(file, { maxLength: 6 }), fc.array(commit, { maxLength: 4 }), (files, commits) => {
        const problems = payloadProblems(files, commits);
        assert.ok(Array.isArray(problems));
        for (const p of problems) assert.equal(typeof p, "string");
        const payloadTouched = files.some((f) => f.paths.some((p) => p === "tokens.css" || p === "SHA256SUMS" || p.startsWith("source/")));
        if (!payloadTouched && !commits.some(isReleasable)) assert.deepEqual(problems, []);
      }),
      RUNS,
    );
  });

  it("treats a breaking commit as releasable", async () => {
    await fc.assert(
      fc.property(commit, (c) => {
        if (isBreaking(c)) assert.ok(isReleasable(c));
      }),
      RUNS,
    );
  });
});

describe("renderMarkdown and slugifyHeading: total over arbitrary text", () => {
  it("renderMarkdown throws nothing but MarkdownError", async () => {
    await fc.assert(
      fc.property(fc.oneof(markdownish, fc.string({ unit: "grapheme", maxLength: 80 })), (source) => {
        try {
          const result = renderMarkdown(source);
          assert.equal(typeof result.html, "string");
          assert.ok(Array.isArray(result.headings));
        } catch (error) {
          if (!(error instanceof MarkdownError)) throw error;
        }
      }),
      RUNS,
    );
  });

  it("slugifyHeading never throws and never emits whitespace", async () => {
    await fc.assert(
      fc.property(fc.oneof(markdownish, fc.string({ unit: "grapheme", maxLength: 80 })), (text) => {
        assert.ok(!/\s/.test(slugifyHeading(text)));
      }),
      RUNS,
    );
  });
});
