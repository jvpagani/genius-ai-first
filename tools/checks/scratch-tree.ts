import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { afterEach } from "vitest";

export type ScratchTree = (
  files: Readonly<Record<string, string>>,
) => Promise<string>;

export function scratchTrees(): ScratchTree {
  const roots: string[] = [];
  afterEach(async () => {
    await Promise.all(
      roots.splice(0).map((root) => rm(root, { force: true, recursive: true })),
    );
  });
  return async (files) => {
    const scratch = resolve(".scratch");
    await mkdir(scratch, { recursive: true });
    const root = await mkdtemp(join(scratch, "tree-"));
    roots.push(root);
    for (const [path, content] of Object.entries(files)) {
      const target = join(root, path);
      if (path.endsWith("/")) {
        await mkdir(target, { recursive: true });
      } else {
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, content);
      }
    }
    return root;
  };
}
