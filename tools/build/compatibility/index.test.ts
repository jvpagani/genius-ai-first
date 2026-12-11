import { describe, expect, it } from 'vitest';

import { checkAutodromoCompatibility } from '@/tools/build/compatibility';

describe('checkAutodromoCompatibility', () => {
  it('aceita código ES2017 compatível com o uglify-es em modo harmony', () => {
    expect(
      checkAutodromoCompatibility(
        '(function(){var a=async function(){await Promise.resolve(2**3)};class B{m(){return`x${1}`}}a();new B})();',
      ),
    ).toBeUndefined();
  });

  it.each([
    ['coalescência nula', 'var a=window.b??1;'],
    ['encadeamento opcional', 'var a=window.b?.c;'],
    ['template marcado com escape inválido', 'var a=String.raw`\\unicode`;'],
    ['catch sem parâmetro', 'try{window.a()}catch{}'],
  ])('recusa %s', (_label, code) => {
    expect(checkAutodromoCompatibility(code)).toContain('ATD-06');
  });

  it('explica a quebra do uglify-es com declarações por desestruturação', () => {
    const message = checkAutodromoCompatibility(
      '(function(x){var a=x.y;let {b}=x;console.log(a,b)})(window);',
    );

    expect(message).toContain('sym.definition is not a function');
    expect(message).toContain('desestruturação');
  });
});
