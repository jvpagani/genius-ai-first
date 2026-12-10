import { describe, expect, it } from 'vitest';

import { filterPlugins, formatInventory } from '@/tools/inventory';
import { validateMetadata } from '@/tools/metadata';

const metadata = (product: string, status: string, ticket: string) => ({
  author: 'Equipe Genius',
  createdAt: '2026-12-09',
  description: `Descrição ${ticket}`,
  pages: ['/'],
  product,
  status,
  ticket,
});

const { plugins } = validateMetadata([
  {
    path: 'clients/grupo-toriba/client.ts',
    value: { domains: ['toriba.com.br'], name: 'Toriba', products: ['sd', 'ws'] },
  },
  {
    path: 'clients/grupo-toriba/ws/exibir-banner-topo/plugin.ts',
    value: metadata('ws', 'draft', 'GEN-2'),
  },
  {
    path: 'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts',
    value: metadata('sd', 'active', 'GEN-1'),
  },
  {
    path: 'globals/produtos/sd/exibir-selo-rodape/plugin.ts',
    value: metadata('sd', 'inactive', 'GEN-3'),
  },
]);

describe('filterPlugins', () => {
  it('filtra por cliente, produto e status', () => {
    expect(
      filterPlugins(plugins, { client: 'grupo-toriba' }).map(({ slug }) => slug),
    ).toStrictEqual(['ocultar-cpf-formulario', 'exibir-banner-topo']);
    expect(filterPlugins(plugins, { product: 'sd' }).map(({ slug }) => slug)).toStrictEqual([
      'ocultar-cpf-formulario',
      'exibir-selo-rodape',
    ]);
    expect(
      filterPlugins(plugins, { client: 'global:produtos/sd', status: 'inactive' }),
    ).toHaveLength(1);
    expect(filterPlugins(plugins, { product: 'ws', status: 'active' })).toStrictEqual([]);
  });
});

describe('formatInventory', () => {
  it('imprime tabela alinhada com totais', () => {
    expect(formatInventory(filterPlugins(plugins, { status: 'active' })).split('\n')).toStrictEqual(
      [
        'CLIENTE       PRODUTO                PLUGIN                  STATUS  CHAMADO  DESCRIÇÃO',
        'grupo-toriba  sd (Showroom Digital)  ocultar-cpf-formulario  active  GEN-1    Descrição GEN-1',
        '',
        '1 plugin(s).',
      ],
    );
  });

  it('avisa quando não há plugins', () => {
    expect(formatInventory([])).toBe('Nenhum plugin encontrado.');
  });
});
