import {
  aliasDefinitions,
  type AliasMatch,
  type Layer,
  locatePath,
  matchAlias,
  type PathLocation,
  toPosixPath,
} from '@/tools/architecture/areas';
import { isMetadataFile } from '@/tools/metadata/locations';

export interface ImportCheck {
  importer: string;
  specifier: string;
  typeOnly: boolean;
}

const allowedLayers: Readonly<Record<Layer, readonly Layer[]>> = {
  autodromo: ['autodromo', 'core'],
  clients: ['autodromo', 'clients', 'core', 'plugins', 'tools', 'ui'],
  core: ['core'],
  fixtures: [],
  globals: ['autodromo', 'core', 'globals', 'plugins', 'tools', 'ui'],
  other: [],
  plugins: ['autodromo', 'core', 'plugins', 'ui'],
  root: ['tools'],
  tools: ['autodromo', 'core', 'plugins', 'tools', 'ui'],
  ui: ['core', 'ui'],
};

export const isRelativeSpecifier = (specifier: string): boolean =>
  specifier === '.' ||
  specifier === '..' ||
  specifier.startsWith('./') ||
  specifier.startsWith('../') ||
  specifier.startsWith('/') ||
  specifier.startsWith('file:') ||
  /^[a-z]:[\\/]/i.test(specifier);

const checkCrossLayer = (
  check: ImportCheck,
  importer: PathLocation,
  match: AliasMatch,
): string | undefined => {
  if (match.surface === 'index') {
    return match.rest.length === 0
      ? undefined
      : `Importe "${match.alias}" pela superfície pública (index.ts), sem caminho interno (EST-02).`;
  }

  if (match.layer === 'plugins') {
    return match.rest.length === 1
      ? undefined
      : 'Importe plugins compartilhados apenas por "@/plugins/<nome>" (EST-02).';
  }

  if (match.layer === 'tools' && (importer.layer === 'clients' || importer.layer === 'globals')) {
    return check.typeOnly && isMetadataFile(toPosixPath(check.importer))
      ? undefined
      : 'Somente client.ts e plugin.ts podem importar de "@/tools", e apenas com "import type" (EST-02).';
  }

  return undefined;
};

const checkSameLayer = (importer: PathLocation, match: AliasMatch): string | undefined => {
  const insideOwnScope =
    importer.scope !== undefined && match.target.startsWith(`${importer.scope}/`);

  if (match.layer === 'plugins') {
    return importer.scope === `${match.folder}/${match.rest[0] ?? ''}`
      ? undefined
      : 'Um plugin compartilhado não pode importar outro plugin compartilhado (EST-02).';
  }

  if (match.layer === 'clients') {
    const ownClientFile = match.target === `clients/${importer.client ?? ''}/client`;
    return ownClientFile || insideOwnScope
      ? undefined
      : 'Um plugin de cliente só importa o próprio client.ts e arquivos da própria pasta (EST-02).';
  }

  if (match.layer === 'globals') {
    return insideOwnScope
      ? undefined
      : 'Um entrypoint global só importa arquivos da própria pasta (EST-02).';
  }

  return undefined;
};

export const checkImport = (check: ImportCheck): string | undefined => {
  if (!check.specifier.startsWith('@/')) {
    return undefined;
  }

  const match = matchAlias(check.specifier);

  if (match === undefined) {
    const known = aliasDefinitions.map(({ alias }) => alias).join(', ');
    return `Alias interno desconhecido "${check.specifier}". Use ${known} (BAS-07).`;
  }

  const importer = locatePath(check.importer);

  if (!allowedLayers[importer.layer].includes(match.layer)) {
    return `A camada "${importer.layer}" não pode importar a camada "${match.layer}" (EST-02).`;
  }

  return match.layer === importer.layer
    ? checkSameLayer(importer, match)
    : checkCrossLayer(check, importer, match);
};
