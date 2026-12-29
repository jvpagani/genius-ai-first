import { type NodePath, traverse, type types } from '@babel/core';

import type { ScopedNames } from '@/tools/build/scoped-styles';

import { isStringRaw, parseBundle } from '@/tools/build/bundle-ast';
import { cssIdentifier, decodeCssIdentifier } from '@/tools/build/css-identifiers';
import { locateCooked, type LocatedText, locateRaw } from '@/tools/build/string-offsets';

type NameFinder = (text: string, isContinued: boolean) => number[];

const authoredName = /tw\\?:|tw\\0*3a|--tw-/i;

const expressionPattern = /(?<!\w)tw\\?:|\\btw\\?:|--tw-/;

const nameStart = String.raw`(?:(?<![\w-])|(?<=\\[fnrtv]))`;

const remainderPattern = /[^\s"&'),;<=>\\\x60|]*/y;

const separatorPattern = /^[\s"&'),;<=>\x60|]/;

const isFragment = (name: string): boolean => /[-/:]$/.test(name);

const failFragment = (name: string, text: string): never => {
  throw new Error(
    `Nome "${name}" incompleto ou montado dinamicamente em ${JSON.stringify(text.trim().slice(0, 120))}: escreva o nome completo da classe ou variável (VIS-07).`,
  );
};

const escapeExpression = (text: string): string => text.replaceAll(/[$()*+.?[\\\]^{|}]/g, '\\$&');

const createNameFinder = ({ classes, properties }: ScopedNames): NameFinder => {
  const known = [...classes]
    .toSorted((first, second) => second.length - first.length)
    .map(escapeExpression)
    .join('|');
  const pattern = new RegExp(
    [
      `${nameStart}(?<class>${known === '' ? '(?!)' : known})(?![\\w-])`,
      `${nameStart}(?<partial>tw:)`,
      String.raw`${nameStart}(?<selector>tw(?=\\)${cssIdentifier})`,
      String.raw`(?<![\w-])(?<property>--tw-(?:${cssIdentifier})?)`,
    ].join('|'),
    'g',
  );

  return (text, isContinued) => {
    const isOpenAt = (end: number): boolean => isContinued && end === text.length;

    const remainderAt = (index: number): string => {
      remainderPattern.lastIndex = index;
      return remainderPattern.exec(text)?.[0] ?? '';
    };

    const checkComplete = (name: string, end: number): void => {
      if (isFragment(name) || isOpenAt(end)) {
        failFragment(name, text);
      }
    };

    return [...text.matchAll(pattern)].flatMap(({ 0: match, groups, index }) => {
      const found: Partial<Record<string, string>> = groups ?? {};
      const end = index + match.length;

      if (found['property'] !== undefined) {
        if (properties.has(decodeCssIdentifier(match))) {
          return [index + '--'.length];
        }
        checkComplete(match, end);
        return [];
      }

      if (found['selector'] !== undefined) {
        const name = decodeCssIdentifier(match);
        if (classes.has(name)) {
          return [index];
        }
        if (name.startsWith('tw:')) {
          checkComplete(name, end);
        }
        return [];
      }

      const remainder = remainderAt(end);

      if (found['class'] === undefined || remainder !== '') {
        checkComplete(`${match}${remainder}`, end + remainder.length);
      }

      return found['class'] === undefined ? [] : [index];
    });
  };
};

const startsSeparated = (node: types.Node): boolean =>
  (node.type === 'StringLiteral' && separatorPattern.test(node.value)) ||
  (node.type === 'TemplateLiteral' && separatorPattern.test(node.quasis[0]?.value.raw ?? ''));

const isContinued = (path: NodePath): boolean => {
  const parent = path.parentPath;

  if (parent.isBinaryExpression({ operator: '+' })) {
    return path.key === 'left' ? !startsSeparated(parent.node.right) : isContinued(parent);
  }
  if (parent.isTemplateLiteral() && path.listKey === 'expressions') {
    const index = Number(path.key) + 1;
    const next = parent.node.quasis[index];
    if (next === undefined || (next.value.raw === '' && next.tail)) {
      return isContinued(parent);
    }
    return !separatorPattern.test(next.value.raw);
  }
  if (parent.isTemplateLiteral()) {
    return isContinued(parent);
  }
  if ((parent.isConditionalExpression() && path.key !== 'test') || parent.isLogicalExpression()) {
    return isContinued(parent);
  }
  return false;
};

export const scopeBundle = (code: string, names: ScopedNames, prefix: string): string => {
  const findNames = createNameFinder(names);
  const edits = new Map<number, number>();

  const scopeText = (
    { offsets, text }: LocatedText,
    start: number,
    isTextContinued: boolean,
  ): void => {
    for (const index of findNames(text, isTextContinued)) {
      const from = offsets[index];
      const to = offsets[index + 'tw'.length];
      if (from === undefined || to === undefined) {
        throw new Error(`Não foi possível localizar uma classe tw: no bundle (${text}).`);
      }
      edits.set(start + from, start + to);
    }
  };

  traverse(parseBundle(code), {
    RegExpLiteral: ({ node }) => {
      if (expressionPattern.test(node.pattern)) {
        failFragment(`/${node.pattern}/`, code.slice(node.start ?? 0, node.end ?? 0));
      }
    },
    StringLiteral: (path) => {
      if (!authoredName.test(path.node.value)) {
        return;
      }
      const start = (path.node.start ?? 0) + 1;
      const located = locateCooked(code.slice(start, (path.node.end ?? 0) - 1));
      scopeText(located, start, isContinued(path));
    },
    TemplateElement: (path) => {
      const { cooked, raw } = path.node.value;
      const template = path.parentPath;
      const tagged = template.parentPath;
      const start = path.node.start ?? 0;
      const isOpen = !path.node.tail || isContinued(template);

      if (tagged.isTaggedTemplateExpression() && authoredName.test(raw)) {
        scopeText(locateRaw(raw), start, isOpen);
      }
      if (!isStringRaw(tagged) && typeof cooked === 'string' && authoredName.test(cooked)) {
        scopeText(locateCooked(raw), start, isOpen);
      }
    },
  });

  let output = '';
  let cursor = 0;

  for (const [start, end] of [...edits].toSorted(([first], [second]) => first - second)) {
    output += `${code.slice(cursor, start)}${prefix}`;
    cursor = end;
  }

  return `${output}${code.slice(cursor)}`;
};
