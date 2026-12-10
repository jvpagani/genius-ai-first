import { describe, expect, it } from 'vitest';

import { checkImport, isRelativeSpecifier } from '@/tools/architecture/imports';

const plugin = 'clients/acme/sd/ocultar-cpf-formulario';
const global = 'globals/produtos/sd/exibir-selo-rodape';

const allowed: [string, string, boolean][] = [
  ['src/core/dom/query.ts', '@/core/dom/wait', false],
  ['src/autodromo/routes.ts', '@/core', false],
  ['src/ui/button.tsx', '@/core', false],
  ['src/plugins/carrossel/index.ts', '@/plugins/carrossel/slides', false],
  ['src/plugins/carrossel/index.ts', '@/autodromo', false],
  [`${plugin}/entry.ts`, '@/plugins/carrossel', false],
  [`${plugin}/entry.ts`, '@/clients/acme/client', false],
  [`${plugin}/entry.ts`, `@/${plugin}/helpers`, false],
  [`${plugin}/plugin.ts`, '@/tools/metadata/plugin-schema', true],
  ['clients/acme/client.ts', '@/tools/metadata/client-schema', true],
  [`${global}/entry.ts`, `@/${global}/helpers`, false],
  [`${plugin}/mascarar-cpf/index.ts`, `@/${plugin}/validar-cpf`, false],
  [`${plugin}/mascarar-cpf/index.ts`, '@/clients/acme/client', false],
  [`${global}/montar-selo/index.ts`, `@/${global}/montar-selo/estilo`, false],
  [`${global}/entry.ts`, '@/ui', false],
  ['tools/cli/validate.ts', '@/tools/repository', false],
  ['eslint.config.ts', '@/tools/eslint/plugin', true],
  ['src/core/index.ts', 'zod', false],
];

const rejected: [string, string, boolean, string][] = [
  ['src/core/dom/query.ts', '@/autodromo', false, 'camada "core" não pode importar'],
  ['src/ui/button.tsx', '@/autodromo', false, 'camada "ui" não pode importar'],
  ['src/autodromo/routes.ts', '@/core/dom/query', false, 'superfície pública'],
  ['src/plugins/carrossel/index.ts', '@/plugins/menu', false, 'outro plugin compartilhado'],
  ['src/plugins/carrossel/index.ts', '@/clients/acme/client', false, 'não pode importar'],
  [`${plugin}/entry.ts`, '@/plugins/carrossel/slides', false, '@/plugins/<nome>'],
  [`${plugin}/entry.ts`, '@/clients/outro/client', false, 'próprio client.ts'],
  [`${plugin}/entry.ts`, '@/clients/acme/sd/outro-plugin-aqui/entry', false, 'própria pasta'],
  [`${plugin}/entry.ts`, '@/tools/metadata/plugin-schema', true, 'Somente client.ts e plugin.ts'],
  [`${plugin}/plugin.ts`, '@/tools/metadata/plugin-schema', false, 'import type'],
  [`${global}/entry.ts`, '@/clients/acme/client', false, 'não pode importar'],
  [`${global}/entry.ts`, '@/globals/marcas/fiat/exibir-selo-topo/entry', false, 'própria pasta'],
  ['tools/cli/validate/index.ts', '@/clients/acme/client', false, 'não pode importar'],
  [`${plugin}/entry.ts`, '@/clients/acme/sd/ocultar-cpf/validar-cpf', false, 'própria pasta'],
  [
    `${plugin}/validar-cpf/index.ts`,
    '@/clients/acme/sd/exibir-preco-card/formatar',
    false,
    'própria pasta',
  ],
  [
    `${global}/montar-selo/index.ts`,
    '@/globals/produtos/sd/exibir-selo-topo/estilo',
    false,
    'própria pasta',
  ],
  [
    `${plugin}/validar-cpf/index.ts`,
    '@/tools/metadata/plugin-schema',
    true,
    'Somente client.ts e plugin.ts',
  ],
  [
    `${plugin}/validar-cpf/plugin.ts`,
    '@/tools/metadata/plugin-schema',
    true,
    'Somente client.ts e plugin.ts',
  ],
  ['src/core/index.ts', '@/desconhecido/x', false, 'Alias interno desconhecido'],
];

describe('checkImport', () => {
  it.each(allowed)('permite %s → %s', (importer, specifier, typeOnly) => {
    expect(checkImport({ importer, specifier, typeOnly })).toBeUndefined();
  });

  it.each(rejected)('bloqueia %s → %s', (importer, specifier, typeOnly, message) => {
    expect(checkImport({ importer, specifier, typeOnly })).toContain(message);
  });
});

describe('isRelativeSpecifier', () => {
  it.each(['.', '..', './a', '../a', '/abs', 'C:\\repo\\a', 'file:///a'])('detecta %s', (value) => {
    expect(isRelativeSpecifier(value)).toBe(true);
  });

  it.each(['@/core', 'zod', 'node:fs', '@scope/pacote'])('aceita %s', (value) => {
    expect(isRelativeSpecifier(value)).toBe(false);
  });
});
