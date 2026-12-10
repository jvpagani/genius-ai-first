import { describe, expect, it } from 'vitest';

import { type PluginMetadata, pluginMetadataSchema } from '@/tools/metadata/plugin-schema';

const plugin: PluginMetadata = {
  author: 'Equipe Genius',
  createdAt: '2026-12-09',
  description: 'Oculta o campo de CPF no formulário de novos.',
  pages: ['/novos/*'],
  product: 'sd',
  status: 'active',
  ticket: 'GEN-123',
};

describe('pluginMetadataSchema', () => {
  it('aceita metadados completos', () => {
    expect(pluginMetadataSchema.safeParse(plugin).success).toBe(true);
  });

  it.each([
    ['sem chamado', { ...plugin, ticket: '' }],
    ['descrição longa', { ...plugin, description: 'x'.repeat(161) }],
    ['sem páginas', { ...plugin, pages: [] }],
    ['produto inválido', { ...plugin, product: 'workspace' }],
    ['status inválido', { ...plugin, status: 'published' }],
    ['data inválida', { ...plugin, createdAt: '09/12/2026' }],
    ['sem autor', { ...plugin, author: undefined }],
    ['chave desconhecida', { ...plugin, url: 'https://cdn' }],
  ])('rejeita %s', (_label, value) => {
    expect(pluginMetadataSchema.safeParse(value).success).toBe(false);
  });
});
