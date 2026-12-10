import { describe, expect, it } from 'vitest';

import { type ClientMetadata, clientMetadataSchema } from '@/tools/metadata/client-schema';

const client: ClientMetadata = {
  domains: ['www.grupotoriba.com.br', 'grupo-toriba.autodromo.app'],
  name: 'Grupo Toriba',
  products: ['sd', 'ws'],
};

describe('clientMetadataSchema', () => {
  it('aceita metadados completos', () => {
    expect(clientMetadataSchema.safeParse(client).success).toBe(true);
  });

  it.each([
    ['nome vazio', { ...client, name: '  ' }],
    ['sem domínios', { ...client, domains: [] }],
    ['domínio com protocolo', { ...client, domains: ['https://www.exemplo.com.br'] }],
    ['domínio maiúsculo', { ...client, domains: ['WWW.EXEMPLO.COM.BR'] }],
    ['domínio repetido', { ...client, domains: ['a.com.br', 'a.com.br'] }],
    ['produto fora do catálogo', { ...client, products: ['wps'] }],
    ['produto all no cliente', { ...client, products: ['all'] }],
    ['sem produtos', { ...client, products: [] }],
    ['chave desconhecida', { ...client, extra: true }],
    ['distinctFrom inválido', { ...client, distinctFrom: ['Outro Cliente'] }],
    ['valor que não é objeto', 'grupo-toriba'],
  ])('rejeita %s', (_label, value) => {
    expect(clientMetadataSchema.safeParse(value).success).toBe(false);
  });
});
