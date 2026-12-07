import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import { listTree } from "#tools/checks/tree.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

describe("listTree", () => {
  it("lists files and folders with relative paths, in order", async () => {
    const root = await scratchTree({
      "README.md": "",
      "src/core/index.ts": "",
      "src/ui/": "",
    });
    expect(await listTree(root)).toEqual([
      { directory: false, path: "README.md" },
      { directory: true, path: "src" },
      { directory: true, path: "src/core" },
      { directory: false, path: "src/core/index.ts" },
      { directory: true, path: "src/ui" },
    ]);
  });

  it("skips what the .gitignore ignores and the .git folder", async () => {
    const root = await scratchTree({
      ".git/HEAD": "",
      ".gitignore": "dist/\n*.log\n",
      "debug.log": "",
      "dist/bundle.js": "",
      "src/a.ts": "",
    });
    expect((await listTree(root)).map((entry) => entry.path)).toEqual([
      ".gitignore",
      "src",
      "src/a.ts",
    ]);
  });
});
