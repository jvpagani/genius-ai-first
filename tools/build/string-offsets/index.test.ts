import { describe, expect, it } from 'vitest';

import { locateCooked, locateRaw } from '@/tools/build/string-offsets';

describe('locateCooked', () => {
  it('resolve os escapes e aponta cada unidade para sua origem', () => {
    const raw = String.raw`a\n\x74\u{1F697}\u2192\'\\`;
    const { offsets, text } = locateCooked(raw);

    expect(text).toBe(`a\nt🚗→'\\`);
    expect(offsets).toStrictEqual([0, 1, 3, 7, 7, 16, 22, 24]);
  });

  it('mantém uma posição por unidade UTF-16 em emoji literal', () => {
    expect(locateCooked('🚗b')).toStrictEqual({ offsets: [0, 1, 2], text: '🚗b' });
  });
});

describe('locateRaw', () => {
  it('não resolve escapes e conta unidades UTF-16', () => {
    expect(locateRaw(String.raw`🚗\n`)).toStrictEqual({
      offsets: [0, 1, 2, 3],
      text: String.raw`🚗\n`,
    });
  });
});
