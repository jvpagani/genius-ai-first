import {
  formatProblem,
  formatViolations,
  unformattedMessage,
  unreadableMessage,
} from "#tools/checks/format.ts";
import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import { describe, expect, it } from "vitest";

const file = "src/sample.tsx";

const scratchTree = scratchTrees();

describe("formatProblem", () => {
  it("accepts Tailwind classes in the order of the Prettier plugin", async () => {
    await expect(
      formatProblem(file, 'export const a = <div className="flex p-4" />;\n'),
    ).resolves.toBeUndefined();
  });

  it("refuses Tailwind classes out of the order of the Prettier plugin", async () => {
    await expect(
      formatProblem(file, 'export const a = <div className="p-4 flex" />;\n'),
    ).resolves.toBe(unformattedMessage);
  });

  it("refuses code outside the Prettier format", async () => {
    await expect(
      formatProblem(file, "export const a = {b:1};\n"),
    ).resolves.toBe(unformattedMessage);
  });

  it("explains a file the Prettier cannot read", async () => {
    const problem = await formatProblem(file, "export const = ;\n");
    expect(problem?.startsWith(`${unreadableMessage}\n`)).toBe(true);
  });
});

describe("unformattedMessage", () => {
  it("cites CODE-1 and how to fix", () => {
    expect(unformattedMessage).toMatch(
      /CODE-1.*Como corrigir: rode `pnpm fix`/u,
    );
  });
});

describe("formatViolations", () => {
  it("shows the file relative to the root, separated by /", async () => {
    const root = await scratchTree({
      "src/core/formatted.ts": "export const a = { b: 1 };\n",
      "src/core/unformatted.ts": "export const a = {b:1};\n",
    });
    expect(await formatViolations(root)).toEqual([
      { file: "src/core/unformatted.ts", message: unformattedMessage },
    ]);
  });
});
