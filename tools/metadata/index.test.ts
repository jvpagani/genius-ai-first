import { describe, expect, it } from 'vitest';

import type { ClientMetadata } from '@/tools/metadata/client-schema';
import type { PluginMetadata } from '@/tools/metadata/plugin-schema';

import { type MetadataRecord, validateMetadata } from '@/tools/metadata';

const client = (domain: string, extra: Partial<ClientMetadata> = {}): ClientMetadata => ({
  domains: [domain],
  name: 'Cliente',
  products: ['sd'],
  ...extra,
});

const plugin = (product: PluginMetadata['product']): PluginMetadata => ({
  author: 'Equipe Genius',
  createdAt: '2026-12-09',
  description: 'Descrição curta.',
  pages: ['/'],
  product,
  status: 'draft',
  ticket: 'GEN-1',
});

const messages = (records: MetadataRecord[]): string[] =>
  validateMetadata(records).issues.map(({ message, path }) => `${path} → ${message}`);

describe('validateMetadata', () => {
  it('aceita clientes distintos e plugins coerentes', () => {
    const report = validateMetadata([
      { path: 'clients/grupo-toriba/client.ts', value: client('toriba.com.br') },
      { path: 'clients/geely-brasil/client.ts', value: client('geely.com.br') },
      { path: 'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts', value: plugin('sd') },
      { path: 'clients/grupo-toriba/all/exibir-selo-rodape/plugin.ts', value: plugin('all') },
      { path: 'globals/produtos/ws/exibir-selo-rodape/plugin.ts', value: plugin('ws') },
      { path: 'globals/marcas/fiat/exibir-selo-rodape/plugin.ts', value: plugin('pm') },
    ]);

    expect(report.issues).toStrictEqual([]);
    expect(report.clients.map(({ slug }) => slug)).toStrictEqual(['grupo-toriba', 'geely-brasil']);
    expect(report.plugins).toHaveLength(4);
  });

  it('bloqueia slugs de clientes parecidos', () => {
    expect(
      messages([
        { path: 'clients/remotors/client.ts', value: client('remotors.com.br') },
        { path: 'clients/grupo-remotors/client.ts', value: client('grupo-remotors.com.br') },
      ]),
    ).toStrictEqual([
      'clients/grupo-remotors/client.ts → Slug parecido com "remotors" (mesmo nome normalizado "remotors"). Reutilize o cliente existente ou, se forem clientes distintos confirmados pelo humano, declare distinctFrom (EST-04).',
    ]);
  });

  it('aceita par parecido declarado em distinctFrom e valida a referência', () => {
    expect(
      messages([
        {
          path: 'clients/guiato/client.ts',
          value: client('guiato.com.br', { distinctFrom: ['guiauto'] }),
        },
        { path: 'clients/guiauto/client.ts', value: client('guiauto.com.br') },
      ]),
    ).toStrictEqual([]);

    expect(
      messages([
        {
          path: 'clients/guiato/client.ts',
          value: client('guiato.com.br', { distinctFrom: ['inexistente'] }),
        },
      ]),
    ).toStrictEqual([
      'clients/guiato/client.ts → distinctFrom referencia "inexistente", que não é outro cliente existente.',
    ]);
  });

  it('bloqueia domínio compartilhado entre clientes', () => {
    expect(
      messages([
        { path: 'clients/grupo-toriba/client.ts', value: client('toriba.com.br') },
        { path: 'clients/geely-brasil/client.ts', value: client('toriba.com.br') },
      ]),
    ).toStrictEqual([
      'clients/geely-brasil/client.ts → Domínio "toriba.com.br" já pertence ao cliente "grupo-toriba" (EST-04).',
    ]);
  });

  it('bloqueia produto divergente da pasta ou ausente no cliente', () => {
    expect(
      messages([
        { path: 'clients/grupo-toriba/client.ts', value: client('toriba.com.br') },
        { path: 'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts', value: plugin('ws') },
        { path: 'clients/grupo-toriba/ws/ocultar-cpf-formulario/plugin.ts', value: plugin('ws') },
        { path: 'globals/produtos/ws/exibir-selo-rodape/plugin.ts', value: plugin('sd') },
      ]),
    ).toStrictEqual([
      'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts → product "ws" difere da pasta do produto "sd" (ATD-03).',
      'clients/grupo-toriba/ws/ocultar-cpf-formulario/plugin.ts → Produto "ws" não consta em products do client.ts (EST-04).',
      'globals/produtos/ws/exibir-selo-rodape/plugin.ts → product "sd" difere da pasta do produto "ws" (ATD-03).',
    ]);
  });

  it('reporta erros de contrato em pt-BR com o campo afetado', () => {
    const [issue] = validateMetadata([
      { path: 'clients/grupo-toriba/client.ts', value: { ...client('toriba.com.br'), name: '' } },
    ]).issues;

    expect(issue).toStrictEqual({
      message: 'name: Informe o nome legível do cliente.',
      path: 'clients/grupo-toriba/client.ts',
    });
  });

  it('ignora arquivos que não são metadados', () => {
    expect(messages([{ path: 'clients/grupo-toriba/sd/x/entry.ts', value: 1 }])).toStrictEqual([]);
  });
});
