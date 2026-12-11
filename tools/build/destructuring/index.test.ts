import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

import { checkAutodromoCompatibility } from '@/tools/build/compatibility';
import { lowerDestructuring } from '@/tools/build/destructuring';

const bundle =
  '"use strict";(()=>{const o={a:1,b:[2,3]};const n=o.a;const {a}=o;const [x,y]=new Set(o.b);for(const [k,v] of Object.entries(o)){log(k,v)}log(n,a,x,y)})();';

describe('lowerDestructuring', () => {
  it('torna aceitável pelo validador do Autódromo um bundle com desestruturação', async () => {
    expect(checkAutodromoCompatibility(bundle)).toContain('ATD-06');

    const lowered = await lowerDestructuring(bundle);

    expect(checkAutodromoCompatibility(lowered)).toBeUndefined();
    expect(lowered).not.toMatch(/\?\?|\?\./);
  });

  it('preserva o comportamento sem criar globais com os helpers do Babel', async () => {
    const logs: unknown[] = [];
    const sandbox: Record<string, unknown> = {
      log: (...values: unknown[]) => {
        logs.push(values);
      },
    };
    const before = Object.keys(sandbox);

    runInNewContext(await lowerDestructuring(bundle), sandbox);

    expect(Object.keys(sandbox).filter((key) => !before.includes(key))).toStrictEqual([]);
    expect(JSON.parse(JSON.stringify(logs))).toStrictEqual([
      ['a', 1],
      ['b', [2, 3]],
      [1, 1, 2, 3],
    ]);
  });

  it('propaga erro de sintaxe como falha', async () => {
    await expect(lowerDestructuring('const = ;')).rejects.toThrow();
  });
});
