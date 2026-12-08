import { gitignore, type IgnoreMatcher } from "#tools/checks/gitignore.ts";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export interface TreeEntry {
  readonly directory: boolean;
  readonly path: string;
}

const gitFolder = ".git";

export async function listTree(root: string): Promise<TreeEntry[]> {
  const ignored = gitignore(await readOptional(join(root, ".gitignore")));
  const entries = await visit(root, "", ignored);
  return entries.sort((a, b) => (a.path < b.path ? -1 : 1));
}

async function readOptional(file: string): Promise<string> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

async function visit(
  root: string,
  folder: string,
  ignored: IgnoreMatcher,
): Promise<TreeEntry[]> {
  const children = await readdir(join(root, folder), { withFileTypes: true });
  const nested = await Promise.all(
    children.map(async (child) => {
      const path = folder === "" ? child.name : `${folder}/${child.name}`;
      const directory = child.isDirectory();
      if (path === gitFolder || ignored(path, directory)) {
        return [];
      }
      const entry: TreeEntry = { directory, path };
      return directory
        ? [entry, ...(await visit(root, path, ignored))]
        : [entry];
    }),
  );
  return nested.flat();
}
