import { cssIdentifier, decodeCssIdentifier } from '@/tools/build/css-identifiers';

export interface ScopedNames {
  classes: ReadonlySet<string>;
  properties: ReadonlySet<string>;
}

export interface ScopedStyles extends ScopedNames {
  css: string;
}

type BlockKind = 'descriptors' | 'global' | 'group' | 'keyframes' | 'scoped';

const tokenPattern = new RegExp(
  String.raw`/\*[\s\S]*?\*/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\(\s*[^"'\s)][^)]*\)|@[\w-]+|${cssIdentifier}|[\s\S]`,
  'g',
);

const identifierPattern = new RegExp(`^${cssIdentifier}$`);

const groupRules = new Set(['@container', '@layer', '@media', '@starting-style', '@supports']);

const isKeyframes = (token: string | undefined): boolean =>
  token === '@keyframes' || token === '@-webkit-keyframes';

const isMeaningful = (token: string): boolean => token.trim() !== '' && !token.startsWith('/*');

const isQuoted = (token: string): boolean => /^["']/.test(token);

const splitSelectors = (tokens: readonly string[]): string[][] => {
  const selectors: string[][] = [[]];
  let depth = 0;

  for (const token of tokens) {
    if (token === '(' || token === '[') {
      depth += 1;
    } else if (token === ')' || token === ']') {
      depth -= 1;
    }
    if (token === ',' && depth === 0) {
      selectors.push([]);
    } else {
      selectors.at(-1)?.push(token);
    }
  }

  return selectors;
};

const isPluginClass = (tokens: readonly string[], index: number): boolean =>
  tokens[index - 1] === '.' && (tokens[index]?.startsWith(String.raw`tw\:`) ?? false);

const describeRule = (tokens: readonly string[]): string => tokens.join('').trim().slice(0, 80);

const animationProperty = /^(?:-webkit-)?animation(?:-name)?$|^--tw-animate(?:-|$)/;

export const scopeStyles = (css: string, prefix: string): ScopedStyles => {
  const tokens = css.match(tokenPattern) ?? [];
  const classes = new Set<string>();
  const properties = new Set<string>();
  const keyframes = new Set<string>();

  for (const [index, token] of tokens.entries()) {
    if (isKeyframes(token)) {
      const name = tokens.slice(index + 1).find(isMeaningful) ?? '';
      if (!identifierPattern.test(name)) {
        throw new Error(
          `@keyframes com nome não isolável (${name}); use um identificador simples.`,
        );
      }
      keyframes.add(name);
    }
  }

  const scopeProperty = (token: string): string => {
    if (!token.startsWith('--tw-')) {
      return token;
    }
    properties.add(decodeCssIdentifier(token));
    return `--${prefix}${token.slice('--tw'.length)}`;
  };

  const scopeSelector = (statement: readonly string[]): string[] =>
    statement.map((token, index) => {
      if (isQuoted(token) && token.includes('tw:')) {
        throw new Error(
          `Classe tw: dentro de seletor de atributo no CSS (${token}); use o seletor de classe (ex.: [&_.tw\\:flex]).`,
        );
      }
      if (isPluginClass(statement, index)) {
        classes.add(decodeCssIdentifier(token));
        return `${prefix}${token.slice('tw'.length)}`;
      }
      return scopeProperty(token);
    });

  const scopeDeclaration = (statement: readonly string[], block: BlockKind): string[] => {
    const property = statement.find(isMeaningful);

    if (property === undefined || block === 'descriptors') {
      return [...statement];
    }
    if (block === 'global' && !property.startsWith('--tw-')) {
      throw new Error(
        `A folha de estilos declara "${property}" fora de uma classe tw:, o que vazaria para o canal e outros plugins (ATD-05).`,
      );
    }

    return statement.map((token, index) => {
      if (!keyframes.has(token) || index === statement.indexOf(property)) {
        return scopeProperty(token);
      }
      if (animationProperty.test(property)) {
        return `${prefix}-${token}`;
      }
      if (property.startsWith('--')) {
        throw new Error(
          `A propriedade "${property}" cita a animação "${token}"; use --animate-* no tema ou a utilitária animate-[...].`,
        );
      }
      return token;
    });
  };

  const openBlock = (
    statement: readonly string[],
    parent: BlockKind,
  ): { kind: BlockKind; prelude: string[] } => {
    const name = statement.find(isMeaningful) ?? '';

    if (isKeyframes(name)) {
      return {
        kind: 'keyframes',
        prelude: statement.map((token) => (keyframes.has(token) ? `${prefix}-${token}` : token)),
      };
    }
    if (name === '@property') {
      if (!statement.some((token) => token.startsWith('--tw-'))) {
        throw new Error(
          `"${describeRule(statement)}" registra uma propriedade global sem o prefixo do tema.`,
        );
      }
      return { kind: 'descriptors', prelude: statement.map(scopeProperty) };
    }
    if (groupRules.has(name)) {
      return {
        kind: parent,
        prelude: name === '@layer' ? scopeLayers(statement) : scopeSelector(statement),
      };
    }
    if (name.startsWith('@')) {
      throw new Error(`Regra CSS global "${name}" não pode ser isolada por plugin (ADR 0005).`);
    }
    if (parent !== 'group') {
      return { kind: parent, prelude: scopeSelector(statement) };
    }

    const isScoped = splitSelectors(statement).every((selector) =>
      selector.some((_token, index) => isPluginClass(selector, index)),
    );

    return { kind: isScoped ? 'scoped' : 'global', prelude: scopeSelector(statement) };
  };

  const scopeLayers = (statement: readonly string[]): string[] =>
    statement.map((token, index) =>
      identifierPattern.test(token) && statement[index - 1] !== '.' ? `${prefix}-${token}` : token,
    );

  const blocks: BlockKind[] = ['group'];
  const output: string[] = [];
  let statement: string[] = [];
  let depth = 0;

  const closeStatement = (): void => {
    const block = blocks.at(-1) ?? 'group';
    const name = statement.find(isMeaningful);

    if (name === '@layer') {
      output.push(...scopeLayers(statement));
    } else if (name !== undefined && block === 'group') {
      throw new Error(`Instrução CSS global "${name}" não pode ser isolada por plugin (ADR 0005).`);
    } else {
      output.push(...scopeDeclaration(statement, block));
    }
    statement = [];
  };

  for (const token of tokens) {
    if (token === '(' || token === '[') {
      depth += 1;
    } else if (token === ')' || token === ']') {
      depth -= 1;
    }

    if (depth > 0 || (token !== '{' && token !== '}' && token !== ';')) {
      statement.push(token);
    } else if (token === '{') {
      const { kind, prelude } = openBlock(statement, blocks.at(-1) ?? 'group');
      output.push(...prelude, token);
      blocks.push(kind);
      statement = [];
    } else {
      closeStatement();
      output.push(token);
      if (token === '}') {
        blocks.pop();
      }
    }
  }
  closeStatement();

  return { classes, css: output.join(''), properties };
};
