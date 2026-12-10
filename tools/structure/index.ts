import type { Issue } from '@/tools/issue';

import { isProductCode } from '@/tools/catalog/products';
import { isClientMetadataFile } from '@/tools/metadata/locations';
import { isKebabCase, isValidFileName, isValidPluginSlug } from '@/tools/naming';

const rootFiles = new Set([
  '.gitattributes',
  '.gitignore',
  '.node-version',
  '.prettierignore',
  '.secretlintignore',
  '.secretlintrc.json',
  'AGENTS.md',
  'CLAUDE.md',
  'eslint.config.ts',
  'GEMINI.md',
  'knip.ts',
  'lefthook.yml',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'prettier.config.ts',
  'README.md',
  'tsconfig.browser.json',
  'tsconfig.json',
  'vitest.config.ts',
]);

const rootFolders = new Set([
  '.agent',
  '.agents',
  '.claude',
  '.codex',
  '.github',
  'clients',
  'docs',
  'fixtures',
  'globals',
  'ia',
  'src',
  'tools',
]);

const sourceLayers = new Set(['autodromo', 'core', 'plugins', 'ui']);

const entryFiles = new Set(['entry.ts', 'entry.tsx']);

const javascriptFile = /\.(?:c|m)?jsx?$/;

const checkNaming = (path: string, segments: readonly string[]): Issue[] => {
  const folders = segments.slice(0, -1);
  const fileName = segments.at(-1) ?? '';
  const issues: Issue[] = folders
    .filter((folder) => !isKebabCase(folder))
    .map((folder) => ({
      message: `Pasta "${folder}" fora de kebab-case ASCII minúsculo (EST-03).`,
      path,
    }));

  return isValidFileName(fileName)
    ? issues
    : [
        ...issues,
        { message: `Arquivo "${fileName}" fora de kebab-case ASCII minúsculo (EST-03).`, path },
      ];
};

const pluginRootFiles = new Set([
  'entry.test.ts',
  'entry.test.tsx',
  'entry.ts',
  'entry.tsx',
  'plugin.ts',
]);

const sourceUnitFiles = new Set(['index.test.ts', 'index.test.tsx', 'index.ts', 'index.tsx']);

const toolUnitFiles = new Set(['index.test.ts', 'index.ts']);

const interfaceUnitFiles = new Set([...sourceUnitFiles, 'index.css']);

const unitFilesOf = (path: string): ReadonlySet<string> => {
  if (path.startsWith('tools/')) {
    return toolUnitFiles;
  }
  return path.startsWith('src/ui/') ? interfaceUnitFiles : sourceUnitFiles;
};

const checkUnitFile = (path: string, segments: readonly string[]): Issue[] => {
  const fileName = segments.at(-1) ?? '';
  const allowed = unitFilesOf(path);

  return allowed.has(fileName)
    ? []
    : [
        {
          message: `Arquivo "${fileName}" fora do padrão de unidade: cada unidade mora na própria pasta com ${[...allowed].toSorted().join(', ')} (EST-07).`,
          path,
        },
      ];
};

const checkPluginFolder = (
  path: string,
  slug: string,
  depth: number,
  segments: readonly string[],
): Issue[] => {
  const issues: Issue[] = [];

  if (!isValidPluginSlug(slug)) {
    issues.push({
      message: `Slug de plugin "${slug}" fora do padrão <verbo-infinitivo>-<elemento>-<local> (EST-03).`,
      path,
    });
  }

  if (segments.length > depth + 1) {
    return [...issues, ...checkUnitFile(path, segments)];
  }

  const fileName = segments.at(-1) ?? '';

  return pluginRootFiles.has(fileName)
    ? issues
    : [
        ...issues,
        {
          message:
            'Na raiz da pasta do plugin só ficam plugin.ts, entry.ts(x) e entry.test.ts(x); o restante vai em subpastas de unidade (EST-07).',
          path,
        },
      ];
};

const checkSource = (path: string, segments: readonly string[]): Issue[] => {
  const [, layer] = segments;

  if (segments.length < 3 || layer === undefined || !sourceLayers.has(layer)) {
    return [
      {
        message:
          'Código em src/ deve ficar em src/core, src/autodromo, src/ui ou src/plugins (EST-01).',
        path,
      },
    ];
  }

  return layer === 'plugins' && segments.length < 4
    ? [{ message: 'Plugins compartilhados ficam em src/plugins/<nome>/ (EST-01).', path }]
    : checkUnitFile(path, segments);
};

const checkClients = (path: string, segments: readonly string[]): Issue[] => {
  const [, , product, slug] = segments;

  if (segments.length === 3 && product === 'client.ts') {
    return [];
  }

  if (segments.length < 5 || product === undefined || slug === undefined) {
    return [
      {
        message:
          'Em clients/ só existem <cliente>/client.ts e <cliente>/<produto>/<plugin>/<arquivo> (EST-01).',
        path,
      },
    ];
  }

  const issues = checkPluginFolder(path, slug, 4, segments);
  return isProductCode(product)
    ? issues
    : [{ message: `Produto "${product}" fora do catálogo oficial (ATD-03).`, path }, ...issues];
};

const checkGlobals = (path: string, segments: readonly string[]): Issue[] => {
  const [, group, scope, slug] = segments;

  if (
    segments.length < 5 ||
    scope === undefined ||
    slug === undefined ||
    (group !== 'produtos' && group !== 'marcas')
  ) {
    return [
      {
        message:
          'Em globals/ só existem produtos/<produto>/<plugin>/<arquivo> ou marcas/<marca>/<plugin>/<arquivo> (EST-01).',
        path,
      },
    ];
  }

  const issues = checkPluginFolder(path, slug, 4, segments);
  return group === 'produtos' && !isProductCode(scope)
    ? [{ message: `Produto "${scope}" fora do catálogo oficial (ATD-03).`, path }, ...issues]
    : issues;
};

const checkFixtures = (path: string, segments: readonly string[]): Issue[] =>
  segments.length < 4
    ? [{ message: 'Fixtures ficam em fixtures/<cliente>/<pagina>/<arquivo> (EST-01).', path }]
    : [];

const areaCheckers: Readonly<
  Record<string, (path: string, segments: readonly string[]) => Issue[]>
> = {
  clients: checkClients,
  fixtures: checkFixtures,
  globals: checkGlobals,
  src: checkSource,
  tools: checkUnitFile,
};

const checkFile = (path: string): Issue[] => {
  const segments = path.split('/');
  const [top = ''] = segments;
  const issues: Issue[] = javascriptFile.test(path)
    ? [{ message: 'Código autoral deve ser TypeScript (.ts ou .tsx) (BAS-05).', path }]
    : [];

  if (segments.length === 1) {
    return rootFiles.has(path)
      ? issues
      : [
          ...issues,
          {
            message: 'Arquivo solto na raiz fora da lista de configurações permitidas (EST-01).',
            path,
          },
        ];
  }

  if (!rootFolders.has(top)) {
    return [
      ...issues,
      { message: `Pasta raiz "${top}" não pertence a nenhuma área do repositório (EST-01).`, path },
    ];
  }

  if (top.startsWith('.')) {
    return issues;
  }

  return [
    ...issues,
    ...checkNaming(path, segments),
    ...(areaCheckers[top]?.(path, segments) ?? []),
  ];
};

const pluginFolderOf = (path: string): string | undefined => {
  const segments = path.split('/');
  const [top] = segments;
  return (top === 'clients' || top === 'globals') && segments.length >= 5
    ? segments.slice(0, 4).join('/')
    : undefined;
};

const checkPluginComposition = (files: readonly string[]): Issue[] => {
  const folders = new Map<string, string[]>();

  for (const file of files) {
    const folder = pluginFolderOf(file);
    if (folder !== undefined) {
      const rootName = file.slice(folder.length + 1);
      const names = folders.get(folder) ?? [];
      folders.set(folder, rootName.includes('/') ? names : [...names, rootName]);
    }
  }

  return [...folders].flatMap(([folder, names]) => {
    const issues: Issue[] = [];
    if (!names.includes('plugin.ts')) {
      issues.push({ message: 'Pasta de plugin sem plugin.ts (EST-04).', path: folder });
    }
    if (names.filter((name) => entryFiles.has(name)).length !== 1) {
      issues.push({
        message: 'Pasta de plugin precisa de exatamente um entry.ts ou entry.tsx (EST-01).',
        path: folder,
      });
    }
    return issues;
  });
};

const isUnitPath = (path: string): boolean => {
  const segments = path.split('/');
  const [top] = segments;
  return (
    top === 'src' ||
    top === 'tools' ||
    ((top === 'clients' || top === 'globals') && segments.length > 5)
  );
};

const checkUnitFolders = (files: readonly string[]): Issue[] => {
  const folders = new Map<string, Set<string>>();

  for (const file of files.filter(isUnitPath)) {
    const separator = file.lastIndexOf('/');
    const folder = file.slice(0, separator);
    folders.set(folder, (folders.get(folder) ?? new Set()).add(file.slice(separator + 1)));
  }

  return [...folders].flatMap(([folder, names]) => {
    const implementations = ['index.ts', 'index.tsx'].filter((name) => names.has(name));
    const hasTest = names.has('index.test.ts') || names.has('index.test.tsx');

    if (implementations.length > 1) {
      return [
        { message: 'A unidade precisa de um único index.ts ou index.tsx (EST-07).', path: folder },
      ];
    }

    return hasTest && implementations.length === 0
      ? [
          {
            message:
              'Teste sem implementação: a unidade precisa de index.ts(x) ao lado do teste (EST-07).',
            path: folder,
          },
        ]
      : [];
  });
};

const checkClientRegistry = (files: readonly string[]): Issue[] => {
  const clients = new Set(
    files.filter((file) => file.startsWith('clients/')).map((file) => file.split('/')[1] ?? ''),
  );
  const registered = new Set(files.filter(isClientMetadataFile));

  return [...clients]
    .filter((client) => !registered.has(`clients/${client}/client.ts`))
    .map((client) => ({
      message: 'Cliente sem client.ts canônico (EST-04).',
      path: `clients/${client}`,
    }));
};

export const validateStructure = (files: readonly string[]): Issue[] => [
  ...files.flatMap(checkFile),
  ...checkPluginComposition(files),
  ...checkUnitFolders(files),
  ...checkClientRegistry(files),
];
