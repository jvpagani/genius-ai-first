import type { PluginEntry } from '@/tools/metadata';

import { productNames } from '@/tools/catalog/products';

export interface InventoryFilters {
  client?: string | undefined;
  product?: string | undefined;
  status?: string | undefined;
}

const ownerLabel = (owner: string): string => {
  const [area, group, scope] = owner.split('/');
  return area === 'clients' ? (group ?? '') : `global:${group ?? ''}/${scope ?? ''}`;
};

export const filterPlugins = (
  plugins: readonly PluginEntry[],
  filters: InventoryFilters,
): PluginEntry[] =>
  plugins
    .filter(({ owner }) => filters.client === undefined || ownerLabel(owner) === filters.client)
    .filter(({ metadata }) => filters.product === undefined || metadata.product === filters.product)
    .filter(({ metadata }) => filters.status === undefined || metadata.status === filters.status)
    .toSorted((first, second) => first.folder.localeCompare(second.folder));

export const formatInventory = (plugins: readonly PluginEntry[]): string => {
  if (plugins.length === 0) {
    return 'Nenhum plugin encontrado.';
  }

  const header = ['CLIENTE', 'PRODUTO', 'PLUGIN', 'STATUS', 'CHAMADO', 'DESCRIÇÃO'];
  const rows = plugins.map(({ metadata, owner, slug }) => [
    ownerLabel(owner),
    `${metadata.product} (${productNames[metadata.product]})`,
    slug,
    metadata.status,
    metadata.ticket,
    metadata.description,
  ]);
  const widths = header.map((title, column) =>
    Math.max(title.length, ...rows.map((row) => (row[column] ?? '').length)),
  );
  const render = (row: readonly string[]): string =>
    row
      .map((cell, column) => cell.padEnd(widths[column] ?? 0))
      .join('  ')
      .trimEnd();

  return [render(header), ...rows.map(render), '', `${String(plugins.length)} plugin(s).`].join(
    '\n',
  );
};
