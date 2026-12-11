import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import * as z from 'zod';

import { toPosixPath } from '@/tools/architecture/areas';

export interface CachedArtifact {
  bytes: number;
  sha256: string;
}

export const cacheFolder = '.cache/build';

const recordSchema = z.strictObject({
  bytes: z.number().int().nonnegative(),
  fingerprint: z.string(),
  inputs: z.record(z.string(), z.string()),
  sha256: z.string(),
});

type CacheRecord = z.output<typeof recordSchema>;

export const hashContent = (content: Buffer | string): string =>
  createHash('sha256').update(content).digest('hex');

const isMissingFile = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

const readOptional = async (path: string): Promise<Buffer | undefined> => {
  try {
    return await readFile(path);
  } catch (error) {
    if (isMissingFile(error)) {
      return undefined;
    }
    throw error;
  }
};

export const hashFiles = async (
  root: string,
  paths: readonly string[],
): Promise<Record<string, string>> => {
  const entries = await Promise.all(
    paths.map(async (path) => {
      const content = await readOptional(resolve(root, path));
      return [path, content === undefined ? '' : hashContent(content)] as const;
    }),
  );
  return Object.fromEntries(entries.toSorted(([first], [second]) => (first < second ? -1 : 1)));
};

const locationsOf = (root: string, folder: string): { code: string; record: string } => {
  const base = join(root, cacheFolder, folder);
  return { code: join(base, 'bundle.js'), record: join(base, 'record.json') };
};

export const cachedCodePath = (root: string, folder: string): string =>
  locationsOf(root, folder).code;

const readRecord = async (path: string): Promise<CacheRecord | undefined> => {
  const content = await readOptional(path);
  if (content === undefined) {
    return undefined;
  }
  try {
    const result = recordSchema.safeParse(JSON.parse(content.toString('utf8')));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
};

const sameInputs = async (root: string, recorded: Readonly<Record<string, string>>) => {
  const current = await hashFiles(root, Object.keys(recorded));
  return Object.entries(recorded).every(([path, hash]) => hash !== '' && current[path] === hash);
};

export const readCache = async (
  root: string,
  folder: string,
  fingerprint: string,
): Promise<CachedArtifact | undefined> => {
  const locations = locationsOf(root, folder);
  const record = await readRecord(locations.record);

  if (record?.fingerprint !== fingerprint || !(await sameInputs(root, record.inputs))) {
    return undefined;
  }

  const code = await readOptional(locations.code);

  return code !== undefined && hashContent(code) === record.sha256
    ? { bytes: code.byteLength, sha256: record.sha256 }
    : undefined;
};

export const writeCache = async (
  root: string,
  folder: string,
  entry: { code: string; fingerprint: string; inputs: Record<string, string> },
): Promise<CachedArtifact> => {
  const locations = locationsOf(root, folder);
  const artifact = {
    bytes: Buffer.byteLength(entry.code),
    sha256: hashContent(entry.code),
  };
  const record: CacheRecord = {
    bytes: artifact.bytes,
    fingerprint: entry.fingerprint,
    inputs: entry.inputs,
    sha256: artifact.sha256,
  };

  await mkdir(join(root, cacheFolder, folder), { recursive: true });
  await rm(locations.record, { force: true });
  await writeFile(locations.code, entry.code);
  await writeFile(locations.record, `${JSON.stringify(record, null, 2)}\n`);

  return artifact;
};

export const removeCache = async (root: string, folder: string): Promise<void> => {
  await rm(join(root, cacheFolder, folder), { force: true, recursive: true });
};

export const pruneCache = async (root: string, keep: ReadonlySet<string>): Promise<void> => {
  const base = join(root, cacheFolder);
  let names: string[];

  try {
    names = await readdir(base, { recursive: true });
  } catch (error) {
    if (isMissingFile(error)) {
      return;
    }
    throw error;
  }

  const stale = names
    .map(toPosixPath)
    .filter((name) => name.endsWith('/record.json'))
    .map((name) => name.slice(0, -'/record.json'.length))
    .filter((folder) => !keep.has(folder));

  await Promise.all(stale.map((folder) => removeCache(root, folder)));
};
