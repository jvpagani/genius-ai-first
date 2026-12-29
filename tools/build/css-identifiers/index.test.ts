import { describe, expect, it } from 'vitest';

import { decodeCssIdentifier } from '@/tools/build/css-identifiers';

describe('decodeCssIdentifier', () => {
  it('resolve escapes literais e hexadecimais', () => {
    expect(decodeCssIdentifier(String.raw`tw\:p-\[1px\]`)).toBe('tw:p-[1px]');
    expect(decodeCssIdentifier(String.raw`tw\:content-\[\'\2192\'\]`)).toBe("tw:content-['→']");
    expect(decodeCssIdentifier(String.raw`\1F697 \32 xl`)).toBe('🚗2xl');
  });
});
