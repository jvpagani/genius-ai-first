import { build, type BuildOptions, type Message, type Plugin } from 'esbuild';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { InputTracker } from '@/tools/build/inputs';

import { toPosixPath } from '@/tools/architecture/areas';

export const bundleOptions = {
  bundle: true,
  charset: 'ascii',
  define: { 'process.env.NODE_ENV': '"production"' },
  format: 'iife',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  legalComments: 'eof',
  logLevel: 'silent',
  metafile: true,
  minify: true,
  platform: 'browser',
  supported: { 'nullish-coalescing': false, 'optional-chain': false },
  target: 'es2017',
  treeShaking: true,
  write: false,
} as const satisfies BuildOptions;

const toolingNodeModules = join(
  resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'),
  'node_modules',
);

const formatMessage = ({ location, text }: Message): string =>
  location === null
    ? text
    : `${toPosixPath(location.file)}:${String(location.line)}:${String(location.column)}: ${text}`;

const readMessages = (error: unknown): Message[] =>
  typeof error === 'object' &&
  error !== null &&
  'errors' in error &&
  Array.isArray(error.errors) &&
  error.errors.length > 0
    ? error.errors.filter(
        (message: unknown): message is Message =>
          typeof message === 'object' && message !== null && 'text' in message,
      )
    : [];

const describeFailure = (error: unknown): string => {
  const messages = readMessages(error);
  if (messages.length > 0) {
    return messages.map(formatMessage).join('\n');
  }
  return error instanceof Error ? error.message : String(error);
};

const trackInputs = (track: InputTracker['track']): Plugin => ({
  name: 'genius-entradas',
  setup: (bundler) => {
    bundler.onLoad({ filter: /.*/, namespace: 'file' }, async ({ path }) => {
      await track(path);
      return undefined;
    });
  },
});

export const bundleEntry = async (
  root: string,
  source: string,
  stylePrefix: string,
  track: InputTracker['track'],
): Promise<string> => {
  let result;

  try {
    result = await build({
      ...bundleOptions,
      absWorkingDir: root,
      define: { ...bundleOptions.define, GENIUS_STYLE_PREFIX: JSON.stringify(stylePrefix) },
      entryPoints: [join(root, source)],
      nodePaths: [toolingNodeModules],
      plugins: [trackInputs(track)],
    });
  } catch (error) {
    throw new Error(`Falha de compilação:\n${describeFailure(error)}`, { cause: error });
  }

  const inputs = Object.keys(result.metafile.inputs).map(toPosixPath).toSorted();
  const toolsInputs = inputs.filter((input) => input.startsWith('tools/'));

  if (toolsInputs.length > 0) {
    throw new Error(
      `Código de tools/ (Node) não pode entrar em bundle de navegador (EST-02): ${toolsInputs.join(', ')}.`,
    );
  }

  return result.outputFiles[0]?.text ?? '';
};
