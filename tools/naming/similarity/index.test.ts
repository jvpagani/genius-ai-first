import { describe, expect, it } from 'vitest';

import {
  compareClientSlugs,
  editDistance,
  findSimilarClientSlugs,
  normalizeClientSlug,
} from '@/tools/naming/similarity';

describe('compareClientSlugs', () => {
  it.each([
    ['remotors', 'gruporemotors'],
    ['remotors', 'grupo-remotors'],
    ['gruporemotors', 'grupo-remotors'],
    ['via-norte', 'grupo-vianorte'],
    ['via-norte', 'grupo-via-norte'],
    ['automob', 'grupo-automob'],
    ['geely-brasil', 'gelly'],
    ['guiato', 'guiauto'],
    ['hit-honda', 'honda-hit'],
    ['toriba', 'touiba'],
  ])('detecta %s ≈ %s (casos reais do legado)', (first, second) => {
    expect(compareClientSlugs(first, second)).toBeDefined();
  });

  it.each([
    ['grupo-toriba', 'geely-brasil'],
    ['hit-honda', 'toriba-honda'],
    ['via-norte', 'via-sul'],
    ['bmw', 'byd'],
    ['jac', 'kia'],
    ['grupo-toriba', 'grupo-remotors'],
  ])('não confunde clientes distintos %s e %s', (first, second) => {
    expect(compareClientSlugs(first, second)).toBeUndefined();
  });
});

describe('normalizeClientSlug', () => {
  it('remove variações de grupo e brasil sem esvaziar o nome', () => {
    expect(normalizeClientSlug('grupo-via-norte')).toBe('vianorte');
    expect(normalizeClientSlug('gruporemotors')).toBe('remotors');
    expect(normalizeClientSlug('geely-brasil')).toBe('geely');
    expect(normalizeClientSlug('grupo')).toBe('grupo');
  });
});

describe('editDistance', () => {
  it('conta inserções, trocas e transposições', () => {
    expect(editDistance('guiato', 'guiauto')).toBe(1);
    expect(editDistance('geely', 'gelly')).toBe(1);
    expect(editDistance('abcd', 'abdc')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
    expect(editDistance('igual', 'igual')).toBe(0);
  });
});

describe('findSimilarClientSlugs', () => {
  it('lista cada par suspeito uma única vez', () => {
    const pairs = findSimilarClientSlugs([
      'remotors',
      'grupo-remotors',
      'grupo-toriba',
      'remotors',
    ]);

    expect(pairs).toStrictEqual([
      { first: 'grupo-remotors', reason: 'mesmo nome normalizado "remotors"', second: 'remotors' },
    ]);
  });
});
