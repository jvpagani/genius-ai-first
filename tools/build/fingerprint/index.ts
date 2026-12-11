import { version as esbuildVersion } from 'esbuild';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as z from 'zod';

import { toPosixPath } from '@/tools/architecture/areas';
import { bundleOptions } from '@/tools/build/bundle';
import { hashContent, hashFiles } from '@/tools/build/cache';
import { compatibilityFingerprint } from '@/tools/build/compatibility';
import { destructuringFingerprint } from '@/tools/build/destructuring';
import { cssTarget } from '@/tools/build/styles';

const buildFolder = dirname(dirname(fileURLToPath(import.meta.url)));

const requireFromTooling = createRequire(import.meta.url);

const packageVersion = (name: string): string =>
  z.object({ version: z.string() }).parse(requireFromTooling(`${name}/package.json`)).version;

const buildSources = async (): Promise<string> => {
  const names = (await readdir(buildFolder, { recursive: true }))
    .map(toPosixPath)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .toSorted();
  const contents = await Promise.all(
    names.map(async (name) => `${name}\n${await readFile(join(buildFolder, name), 'utf8')}`),
  );
  return hashContent(contents.join('\n'));
};

export const computeFingerprint = async (root: string): Promise<string> =>
  hashContent(
    JSON.stringify({
      bundleOptions,
      compatibility: compatibilityFingerprint,
      cssTarget,
      destructuring: destructuringFingerprint,
      projectFiles: await hashFiles(root, ['package.json', 'pnpm-lock.yaml', 'tsconfig.json']),
      sources: await buildSources(),
      versions: {
        '@babel/core': packageVersion('@babel/core'),
        '@babel/plugin-transform-destructuring': packageVersion(
          '@babel/plugin-transform-destructuring',
        ),
        esbuild: esbuildVersion,
        tailwindcss: packageVersion('tailwindcss'),
        'uglify-es': packageVersion('uglify-es'),
      },
    }),
  );
