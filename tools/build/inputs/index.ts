import { realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';

import { toPosixPath } from '@/tools/architecture/areas';
import { hashContent, isMissingFile } from '@/tools/build/cache';
import { fileVersion, openFileLimit, readFile } from '@/tools/build/files';
import { runWithConcurrency } from '@/tools/build/pool';

export interface InputTracker {
  findChanged: (paths: readonly string[]) => Promise<string[]>;
  hashTracked: (paths: readonly string[]) => Promise<Record<string, string>>;
  nameOf: (path: string) => string;
  track: (path: string) => Promise<void>;
}

interface FileStamp {
  hash: string;
  version: string;
}

const readStamp = async (path: string): Promise<FileStamp> => {
  try {
    const version = await fileVersion(path);
    return { hash: hashContent(await readFile(path)), version };
  } catch (error) {
    if (isMissingFile(error)) {
      return { hash: '', version: '' };
    }
    throw error;
  }
};

const isInside = (folder: string, path: string): boolean => {
  const name = toPosixPath(relative(folder, path));
  return name !== '..' && !name.startsWith('../') && !isAbsolute(name);
};

export const createInputTracker = (root: string): InputTracker => {
  const stamps = new Map<string, Promise<FileStamp>>();

  const canonicalRoot = realpathSync.native(root);

  const nameOf = (path: string): string => {
    const base = !isInside(root, path) && isInside(canonicalRoot, path) ? canonicalRoot : root;
    return toPosixPath(relative(base, path));
  };

  const stampOf = async (path: string): Promise<FileStamp> => {
    const stamp = stamps.get(resolve(path));
    if (stamp === undefined) {
      throw new Error(`Entrada usada na compilação sem carimbo de leitura: ${path}.`);
    }
    return stamp;
  };

  return {
    findChanged: async (paths) => {
      const checked = await runWithConcurrency([...new Set(paths)], openFileLimit, async (path) => {
        const before = await stampOf(path);
        const after = await readStamp(path);
        return after.hash === before.hash && after.version === before.version ? [] : [path];
      });
      return checked.flat();
    },
    hashTracked: async (paths) => {
      const hashes = await Promise.all(
        paths.map(async (path) => [nameOf(path), (await stampOf(path)).hash] as const),
      );
      return Object.fromEntries(hashes.toSorted(([first], [second]) => (first < second ? -1 : 1)));
    },
    nameOf,
    track: async (path) => {
      const target = resolve(path);
      const stamp = stamps.get(target) ?? readStamp(target);
      stamps.set(target, stamp);
      await stamp;
    },
  };
};
