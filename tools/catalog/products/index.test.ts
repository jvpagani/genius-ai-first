import { describe, expect, it } from 'vitest';

import { isProductCode, productCodes, productNames } from '@/tools/catalog/products';

describe('catálogo de produtos', () => {
  it('nomeia cada código do catálogo', () => {
    expect(Object.keys(productNames).toSorted()).toStrictEqual([...productCodes].toSorted());
  });

  it.each(productCodes)('reconhece %s', (code) => {
    expect(isProductCode(code)).toBe(true);
  });

  it.each(['workspace', 'SD', '', 'toString'])('recusa %j', (value) => {
    expect(isProductCode(value)).toBe(false);
  });
});
