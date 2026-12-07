import { legacyTerms } from "#tools/checks/legacy-terms-config.ts";
import {
  legacyTermsFile,
  legacyTermViolations,
  termViolations,
} from "#tools/checks/legacy-terms.ts";
import { formatViolation } from "#tools/checks/report.ts";
import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

const term = ["old", "thing"].join("-");

async function problems(
  files: Readonly<Record<string, string>>,
  terms?: readonly string[],
): Promise<string[]> {
  const violations = await legacyTermViolations(
    await scratchTree(files),
    terms,
  );
  return violations.map(formatViolation);
}

describe("termViolations", () => {
  it("accepts text without the terms", () => {
    expect(termViolations("a.md", "nothing old here\n", [term])).toEqual([]);
  });

  it("refuses every occurrence, in any case, with line and column", () => {
    const text = `first line\nuse ${term} and ${term.toUpperCase()}\n`;
    expect(termViolations("a.md", text, [term]).map(formatViolation)).toEqual([
      expect.stringMatching(
        /^a\.md:2:5 PLAT-2: Termo do legado "old-thing"\. Como corrigir: tire o termo e reescreva do zero/u,
      ),
      expect.stringMatching(/^a\.md:2:19 PLAT-2: /u),
    ]);
  });

  it("ignores an empty term", () => {
    expect(termViolations("a.md", "text", [""])).toEqual([]);
  });
});

describe("legacyTermViolations", () => {
  it("refuses the terms in files and names the git does not ignore", async () => {
    expect(
      await problems(
        {
          ".gitignore": "ignored/\n",
          [`docs/${term}.md`]: "",
          "ignored/notes.md": term,
          "src/core/index.ts": `export const a = "${term}";\n`,
        },
        [term],
      ),
    ).toEqual([
      expect.stringMatching(
        /^docs\/old-thing\.md PLAT-2: Termo do legado "old-thing" no nome\. Como corrigir: /u,
      ),
      expect.stringMatching(
        /^src\/core\/index\.ts:1:19 PLAT-2: Termo do legado "old-thing"\./u,
      ),
    ]);
  });

  it("uses the list of the configuration, which is the only exception", async () => {
    const [first = ""] = legacyTerms;
    expect(first).not.toBe("");
    expect(
      await problems({
        [legacyTermsFile]: `export const terms = ["${first}"];\n`,
        "README.md": `see ${first}\n`,
      }),
    ).toEqual([expect.stringMatching(/^README\.md:1:5 PLAT-2: /u)]);
  });
});
