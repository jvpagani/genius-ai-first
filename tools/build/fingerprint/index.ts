import { version as esbuildVersion } from 'esbuild';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as z from 'zod';

import type { InputTracker } from '@/tools/build/inputs';

import { toPosixPath } from '@/tools/architecture/areas';
import { bundleOptions } from '@/tools/build/bundle';
import { hashContent } from '@/tools/build/cache';
import { compatibilityFingerprint } from '@/tools/build/compatibility';
import { destructuringFingerprint } from '@/tools/build/destructuring';
import { listFolder, readFile } from '@/tools/build/files';
import { cssTarget } from '@/tools/build/styles';

const configurationFiles = ['package.json', 'pnpm-lock.yaml', 'tsconfig.json'];

const buildFolder = dirname(dirname(fileURLToPath(import.meta.url)));

const requireFromTooling = createRequire(import.meta.url);

const packageVersion = (name: string): string =>
  z.object({ version: z.string() }).parse(requireFromTooling(`${name}/package.json`)).version;

const buildSources = async (): Promise<string> => {
  const names = (await listFolder(buildFolder))
    .map(toPosixPath)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .toSorted();
  const contents = await Promise.all(
    names.map(
      async (name) => `${name}\n${(await readFile(join(buildFolder, name))).toString('utf8')}`,
    ),
  );
  return hashContent(contents.join('\n'));
};

export const configurationPaths = (root: string): string[] =>
  configurationFiles.map((name) => join(root, name));

export const computeFingerprint = async (root: string, inputs: InputTracker): Promise<string> => {
  const configuration = configurationPaths(root);
  await Promise.all(configuration.map(inputs.track));

  return hashContent(
    JSON.stringify({
      bundleOptions,
      compatibility: compatibilityFingerprint,
      cssTarget,
      destructuring: destructuringFingerprint,
      projectFiles: await inputs.hashTracked(configuration),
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
};
