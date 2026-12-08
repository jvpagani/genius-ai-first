import {
  ceiling,
  ceilingViolations,
  isPipelineFile,
  lineCount,
} from "#tools/checks/pipeline-ceiling.ts";
import { formatViolation } from "#tools/checks/report.ts";
import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

function linesOf(count: number): string {
  return "linha\n".repeat(count);
}

describe("lineCount", () => {
  it("counts lines with or without a final line break", () => {
    expect(lineCount("")).toBe(0);
    expect(lineCount("a")).toBe(1);
    expect(lineCount("a\n")).toBe(1);
    expect(lineCount("a\r\nb\r\n")).toBe(2);
    expect(lineCount("a\n\n")).toBe(2);
  });
});

describe("isPipelineFile", () => {
  it("covers pipeline, CLAUDE.md and the agents", () => {
    expect(
      [
        ".claude/agents/reviewer.md",
        ".claude/agents/nested/a.md",
        ".claude/settings.json",
        "CLAUDE.md",
        "README.md",
        "docs/CLAUDE.md",
        "pipeline/rules/code.md",
        "pipeline/when/deep/a.md",
      ].filter(isPipelineFile),
    ).toEqual([
      ".claude/agents/reviewer.md",
      "CLAUDE.md",
      "pipeline/rules/code.md",
      "pipeline/when/deep/a.md",
    ]);
  });
});

describe("ceilingViolations", () => {
  it("accepts pipeline files up to the ceiling", async () => {
    const root = await scratchTree({
      ".claude/agents/reviewer.md": linesOf(ceiling),
      "CLAUDE.md": linesOf(ceiling),
      "pipeline/rules/code.md": linesOf(ceiling),
    });
    expect(await ceilingViolations(root)).toEqual([]);
  });

  it("refuses pipeline files above the ceiling and ignores other files", async () => {
    const root = await scratchTree({
      ".claude/agents/reviewer.md": linesOf(ceiling + 1),
      ".gitignore": "pipeline/drafts/\n",
      "CLAUDE.md": linesOf(ceiling + 2),
      "pipeline/drafts/a.md": linesOf(ceiling + 1),
      "pipeline/when/repair.md": linesOf(ceiling + 1),
      "README.md": linesOf(ceiling + 1),
    });
    expect((await ceilingViolations(root)).map(formatViolation)).toEqual([
      expect.stringMatching(
        /^\.claude\/agents\/reviewer\.md Teto da pipeline: Arquivo da pipeline com 151 linhas; o teto é 150\. Como corrigir: corte antes de acrescentar/u,
      ),
      expect.stringMatching(/^CLAUDE\.md Teto da pipeline: .* 152 linhas/u),
      expect.stringMatching(/^pipeline\/when\/repair\.md Teto da pipeline: /u),
    ]);
  });
});
