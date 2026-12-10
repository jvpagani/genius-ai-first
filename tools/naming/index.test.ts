import { describe, expect, it } from 'vitest';

import { isKebabCase, isValidFileName, isValidPluginSlug } from '@/tools/naming';

describe('isKebabCase', () => {
  it.each(['grupo-toriba', 'geely-brasil', 'a1', 'sd'])('aceita %s', (value) => {
    expect(isKebabCase(value)).toBe(true);
  });

  it.each(['Grupo', 'grupo_toriba', 'aribé', 'grupo--x', '-x', 'x-', 'com espaço', ''])(
    'rejeita %s',
    (value) => {
      expect(isKebabCase(value)).toBe(false);
    },
  );
});

describe('isValidFileName', () => {
  it.each(['entry.ts', 'entry.test.tsx', 'client.ts', 'README.md', 'pagina-inicial.html'])(
    'aceita %s',
    (value) => {
      expect(isValidFileName(value)).toBe(true);
    },
  );

  it.each(['Entry.ts', 'meu_arquivo.ts', '.gitkeep', 'readme.MD', 'ação.ts'])(
    'rejeita %s',
    (value) => {
      expect(isValidFileName(value)).toBe(false);
    },
  );
});

describe('isValidPluginSlug', () => {
  it.each([
    'adicionar-carrossel-marcas',
    'ocultar-cpf-formulario-novos',
    'exibir-selo-rodape',
    'corrigir-link-menu',
    'compor-banner-topo',
  ])('aceita %s', (value) => {
    expect(isValidPluginSlug(value)).toBe(true);
  });

  it.each([
    'carrossel-marcas-home',
    'hide-cpf-form',
    'adicionar-carrossel',
    'Adicionar-x-y',
    'add-banner-top',
  ])('rejeita %s', (value) => {
    expect(isValidPluginSlug(value)).toBe(false);
  });
});
