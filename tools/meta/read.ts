import { readdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export interface ClientFolder {
  readonly scripts: readonly string[];
  readonly slug: string;
}

export type Metadata =
  | { readonly error: string; readonly state: "broken" }
  | { readonly state: "loaded"; readonly value: unknown }
  | { readonly state: "missing" };

export const clientMetadataFile = "client.ts";

export const clientsFolder = "clients";

export const entryFiles = ["entry.ts", "entry.tsx"] as const;

export const scriptMetadataFile = "script.ts";

export function clientMetadataPath(client: string): string {
  return [clientsFolder, client, clientMetadataFile].join("/");
}

export async function listClients(root: string): Promise<ClientFolder[]> {
  const folder = join(root, clientsFolder);
  const slugs = await subfolders(folder);
  return Promise.all(
    slugs.map(async (slug) => ({
      scripts: await subfolders(join(folder, slug)),
      slug,
    })),
  );
}

export async function loadMetadata(
  root: string,
  path: string,
): Promise<Metadata> {
  const file = resolve(root, path);
  if (!(await isFile(file))) {
    return { state: "missing" };
  }
  try {
    const module: unknown = await import(pathToFileURL(file).href);
    if (typeof module !== "object" || module === null) {
      return { error: "o módulo não carregou.", state: "broken" };
    }
    if (!("default" in module)) {
      return { error: "falta o `export default`.", state: "broken" };
    }
    return { state: "loaded", value: module.default };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { error: `não carregou: ${reason}`, state: "broken" };
  }
}

export function scriptMetadataPath(client: string, script: string): string {
  return [clientsFolder, client, script, scriptMetadataFile].join("/");
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch (error) {
    if (isMissing(error)) {
      return false;
    }
    throw error;
  }
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function subfolders(folder: string): Promise<string[]> {
  try {
    const entries = await readdir(folder, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if (isMissing(error)) {
      return [];
    }
    throw error;
  }
}
