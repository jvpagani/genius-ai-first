import { parseSync, traverse } from '@babel/core';
import { transform } from 'esbuild';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { compile } from 'tailwindcss';

import type { InputTracker } from '@/tools/build/inputs';

import { toPosixPath } from '@/tools/architecture/areas';
import { readFile } from '@/tools/build/files';

export interface CompiledStyles {
  css: string;
  dependencies: string[];
}

export const stylesheetPath = 'src/ui/styles/index.css';

export const cssTarget = ['chrome111', 'edge111', 'firefox128', 'safari16.4'];

const requireFromTooling = createRequire(import.meta.url);

const runtimeStrings = (code: string): string[] => {
  const ast = parseSync(code, {
    babelrc: false,
    browserslistConfigFile: false,
    configFile: false,
    sourceType: 'script',
  });

  if (ast === null) {
    throw new Error('Não foi possível analisar o bundle para extrair as classes tw:.');
  }

  const values: string[] = [];

  traverse(ast, {
    StringLiteral: (path) => {
      values.push(path.node.value);
    },
    TemplateElement: (path) => {
      const { cooked, raw } = path.node.value;
      const template = path.parentPath.parentPath;
      const tag = template.isTaggedTemplateExpression() ? template.get('tag') : undefined;
      const isStringRaw =
        tag?.isMemberExpression() === true &&
        tag.get('object').isIdentifier({ name: 'String' }) &&
        tag.get('property').isIdentifier({ name: 'raw' });

      if (tag !== undefined) {
        values.push(raw);
      }
      if (!isStringRaw && typeof cooked === 'string') {
        values.push(cooked);
      }
    },
  });

  return values;
};

const classSeparator = /[\t\n\f\r ]+/;

const isNameCharacter = (character: string): boolean => /[\w$\\-]/.test(character);

const closingOf: Readonly<Record<string, string>> = { '(': ')', '[': ']' };

const readMarkupCandidate = (value: string, start: number): string => {
  const closers: string[] = [];
  let index = start;

  while (index < value.length) {
    const character = value.charAt(index);
    const closer = closingOf[character];

    if (/\s/.test(character) || (closers.length === 0 && /[`"'<>]/.test(character))) {
      break;
    }
    if (closer !== undefined) {
      closers.push(closer);
    } else if (character === closers.at(-1)) {
      closers.pop();
    }
    index += 1;
  }

  const candidate = value.slice(start, index);

  if (closers.length > 0) {
    throw new Error(
      `Classe tw: incompleta ou montada dinamicamente ("${candidate}"): escreva o nome completo da classe (VIS-07).`,
    );
  }

  return candidate;
};

const candidatesOf = (value: string): string[] => {
  const tokens = value.split(classSeparator).filter((token) => token.startsWith('tw:'));
  const markup = [...value.matchAll(/tw:/g)]
    .filter(({ index }) => index === 0 || !isNameCharacter(value.charAt(index - 1)))
    .map(({ index }) => readMarkupCandidate(value, index));

  return [...tokens, ...markup].filter((candidate) => candidate.length > 'tw:'.length);
};

export const extractCandidates = (code: string): string[] =>
  [...new Set(runtimeStrings(code).flatMap(candidatesOf))].toSorted();

const resolveStylesheet = (id: string, base: string): string => {
  if (id.startsWith('.') || isAbsolute(id)) {
    return resolve(base, id);
  }

  const path = requireFromTooling.resolve(id);

  if (!path.endsWith('.css')) {
    throw new Error(`Importe CSS por caminho explícito de arquivo .css (recebido "${id}").`);
  }

  return path;
};

const hasRules = (css: string): boolean => css.replaceAll(/@layer[^{};]*;/g, '').trim() !== '';

export const compileStyles = async (
  root: string,
  code: string,
  track: InputTracker['track'] = () => Promise.resolve(),
): Promise<CompiledStyles> => {
  const entry = join(root, stylesheetPath);
  const dependencies: string[] = [];
  const readStylesheet = async (path: string): Promise<string> => {
    dependencies.push(path);
    await track(path);
    return (await readFile(path)).toString('utf8');
  };
  const compiler = await compile(await readStylesheet(entry), {
    base: dirname(entry),
    loadModule: () =>
      Promise.reject(new Error('Plugins e configurações JS do Tailwind não são suportados.')),
    loadStylesheet: async (id, base) => {
      const path = resolveStylesheet(id, base);
      return { base: dirname(path), content: await readStylesheet(path), path };
    },
  });
  const minified = await transform(compiler.build(extractCandidates(code)), {
    legalComments: 'none',
    loader: 'css',
    minify: true,
    target: cssTarget,
  });

  return {
    css: hasRules(minified.code) ? minified.code.trim() : '',
    dependencies: dependencies.map(toPosixPath),
  };
};

export const injectStyles = async (styleId: string, css: string, code: string): Promise<string> => {
  if (css === '') {
    return code;
  }

  const injector = await transform(
    `(function(){var d=document,i=${JSON.stringify(styleId)};if(d.getElementById(i))return;var s=d.createElement("style");s.id=i;s.textContent=${JSON.stringify(css)};(d.head||d.documentElement).appendChild(s)})();`,
    { minify: true, target: 'es2017' },
  );

  return `${injector.code}${code}`;
};
