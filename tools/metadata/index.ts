import * as z from 'zod';

import type { Issue } from '@/tools/issue';

import { clientMetadataSchema } from '@/tools/metadata/client-schema';
import { isClientMetadataFile, isPluginMetadataFile } from '@/tools/metadata/locations';
import { pluginMetadataSchema } from '@/tools/metadata/plugin-schema';
import { findSimilarClientSlugs } from '@/tools/naming/similarity';

export interface MetadataRecord {
  path: string;
  value: unknown;
}

export interface MetadataReport {
  clients: ClientEntry[];
  issues: Issue[];
  plugins: PluginEntry[];
}

export interface PluginEntry {
  folder: string;
  metadata: z.output<typeof pluginMetadataSchema>;
  owner: string;
  slug: string;
}

interface ClientEntry {
  metadata: z.output<typeof clientMetadataSchema>;
  slug: string;
}

const errorMap = z.locales.ptBR().localeError;

const schemaIssues = (path: string, error: z.ZodError): Issue[] =>
  error.issues.map((issue) => ({
    message: `${issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''}${issue.message}`,
    path,
  }));

const parseClients = (records: readonly MetadataRecord[], issues: Issue[]): ClientEntry[] =>
  records
    .filter(({ path }) => isClientMetadataFile(path))
    .flatMap(({ path, value }) => {
      const result = clientMetadataSchema.safeParse(value, { error: errorMap });
      if (!result.success) {
        issues.push(...schemaIssues(path, result.error));
        return [];
      }
      return [{ metadata: result.data, slug: path.split('/')[1] ?? '' }];
    });

const parsePlugins = (records: readonly MetadataRecord[], issues: Issue[]): PluginEntry[] =>
  records
    .filter(({ path }) => isPluginMetadataFile(path))
    .flatMap(({ path, value }) => {
      const result = pluginMetadataSchema.safeParse(value, { error: errorMap });
      if (!result.success) {
        issues.push(...schemaIssues(path, result.error));
        return [];
      }
      const segments = path.split('/');
      return [
        {
          folder: segments.slice(0, 4).join('/'),
          metadata: result.data,
          owner: segments.slice(0, 3).join('/'),
          slug: segments[3] ?? '',
        },
      ];
    });

const checkClientRelations = (clients: readonly ClientEntry[]): Issue[] => {
  const slugs = new Set(clients.map(({ slug }) => slug));
  const pathOf = (slug: string): string => `clients/${slug}/client.ts`;
  const acknowledged = (first: string, second: string): boolean =>
    clients.some(
      ({ metadata, slug }) =>
        (slug === first && metadata.distinctFrom?.includes(second) === true) ||
        (slug === second && metadata.distinctFrom?.includes(first) === true),
    );

  const references = clients.flatMap(({ metadata, slug }) =>
    (metadata.distinctFrom ?? [])
      .filter((other) => other === slug || !slugs.has(other))
      .map((other) => ({
        message: `distinctFrom referencia "${other}", que não é outro cliente existente.`,
        path: pathOf(slug),
      })),
  );

  const similar = findSimilarClientSlugs([...slugs])
    .filter(({ first, second }) => !acknowledged(first, second))
    .map(({ first, reason, second }) => ({
      message: `Slug parecido com "${second}" (${reason}). Reutilize o cliente existente ou, se forem clientes distintos confirmados pelo humano, declare distinctFrom (EST-04).`,
      path: pathOf(first),
    }));

  const owners = new Map<string, string>();
  const domains = clients.flatMap(({ metadata, slug }) =>
    metadata.domains.flatMap((domain) => {
      const owner = owners.get(domain);
      owners.set(domain, owner ?? slug);
      return owner === undefined
        ? []
        : [
            {
              message: `Domínio "${domain}" já pertence ao cliente "${owner}" (EST-04).`,
              path: pathOf(slug),
            },
          ];
    }),
  );

  return [...references, ...similar, ...domains];
};

const checkPluginRelations = (
  plugins: readonly PluginEntry[],
  clients: readonly ClientEntry[],
): Issue[] =>
  plugins.flatMap(({ folder, metadata, owner }) => {
    const [area, group, scope] = owner.split('/');
    const path = `${folder}/plugin.ts`;
    const folderProduct = area === 'clients' ? scope : group === 'produtos' ? scope : undefined;

    if (folderProduct !== undefined && metadata.product !== folderProduct) {
      return [
        {
          message: `product "${metadata.product}" difere da pasta do produto "${folderProduct}" (ATD-03).`,
          path,
        },
      ];
    }

    const client = area === 'clients' ? clients.find(({ slug }) => slug === group) : undefined;
    const product = metadata.product;
    const outsideClientProducts =
      client !== undefined &&
      product !== 'all' &&
      !client.metadata.products.some((code) => code === product);

    return outsideClientProducts
      ? [{ message: `Produto "${product}" não consta em products do client.ts (EST-04).`, path }]
      : [];
  });

export const validateMetadata = (records: readonly MetadataRecord[]): MetadataReport => {
  const issues: Issue[] = [];
  const clients = parseClients(records, issues);
  const plugins = parsePlugins(records, issues);

  return {
    clients,
    issues: [
      ...issues,
      ...checkClientRelations(clients),
      ...checkPluginRelations(plugins, clients),
    ],
    plugins,
  };
};
