export interface AliasDefinition {
  alias: string;
  folder: string;
  layer: Layer;
  surface: 'folder' | 'index';
}

export interface AliasMatch extends AliasDefinition {
  rest: string[];
  target: string;
}

export type Layer =
  | 'autodromo'
  | 'clients'
  | 'core'
  | 'fixtures'
  | 'globals'
  | 'other'
  | 'plugins'
  | 'root'
  | 'tools'
  | 'ui';

export interface PathLocation {
  client: string | undefined;
  layer: Layer;
  scope: string | undefined;
}

export const aliasDefinitions: readonly AliasDefinition[] = [
  { alias: '@/autodromo', folder: 'src/autodromo', layer: 'autodromo', surface: 'index' },
  { alias: '@/clients', folder: 'clients', layer: 'clients', surface: 'folder' },
  { alias: '@/core', folder: 'src/core', layer: 'core', surface: 'index' },
  { alias: '@/globals', folder: 'globals', layer: 'globals', surface: 'folder' },
  { alias: '@/plugins', folder: 'src/plugins', layer: 'plugins', surface: 'folder' },
  { alias: '@/tools', folder: 'tools', layer: 'tools', surface: 'folder' },
  { alias: '@/ui', folder: 'src/ui', layer: 'ui', surface: 'index' },
];

export const expectedTsconfigPaths = (): Record<string, string[]> =>
  Object.fromEntries(
    aliasDefinitions.flatMap(({ alias, folder, surface }) => {
      const wildcard: [string, string[]] = [`${alias}/*`, [`./${folder}/*`]];
      return surface === 'index' ? [[alias, [`./${folder}`]], wildcard] : [wildcard];
    }),
  );

export const toPosixPath = (path: string): string => path.replaceAll('\\', '/');

const scopeOf = (segments: readonly string[], depth: number): string | undefined =>
  segments.length > depth ? segments.slice(0, depth).join('/') : undefined;

export const locatePath = (relativePath: string): PathLocation => {
  const segments = toPosixPath(relativePath).split('/');
  const [top, second] = segments;
  const none = { client: undefined, scope: undefined };

  if (segments.length === 1) {
    return { ...none, layer: 'root' };
  }

  if (top === 'src' && (second === 'core' || second === 'autodromo' || second === 'ui')) {
    return { ...none, layer: second, scope: `src/${second}` };
  }

  if (top === 'src' && second === 'plugins') {
    return { ...none, layer: 'plugins', scope: scopeOf(segments, 3) };
  }

  if (top === 'clients') {
    return { client: second, layer: 'clients', scope: scopeOf(segments, 4) };
  }

  if (top === 'globals') {
    return { ...none, layer: 'globals', scope: scopeOf(segments, 4) };
  }

  if (top === 'tools' || top === 'fixtures') {
    return { ...none, layer: top, scope: top };
  }

  return { ...none, layer: 'other' };
};

export const matchAlias = (specifier: string): AliasMatch | undefined => {
  const definition = aliasDefinitions.find(
    ({ alias }) => specifier === alias || specifier.startsWith(`${alias}/`),
  );

  if (definition === undefined) {
    return undefined;
  }

  const rest = specifier
    .slice(definition.alias.length)
    .split('/')
    .filter((segment) => segment !== '');

  return { ...definition, rest, target: [definition.folder, ...rest].join('/') };
};
