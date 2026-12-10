import { describe, expect, it } from 'vitest';

import { runWithConcurrency } from '@/tools/build/pool';

describe('runWithConcurrency', () => {
  it('nunca excede o limite e preserva a ordem dos resultados', async () => {
    let running = 0;
    let peak = 0;

    const results = await runWithConcurrency([5, 1, 4, 2, 3, 0], 2, async (delay) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, delay));
      running -= 1;
      return delay * 10;
    });

    expect(peak).toBe(2);
    expect(results).toStrictEqual([50, 10, 40, 20, 30, 0]);
  });

  it('funciona sem itens', async () => {
    expect(await runWithConcurrency([], 3, () => Promise.resolve(1))).toStrictEqual([]);
  });

  it.each([0, -1, 1.5, Number.NaN])('recusa limite inválido %s', async (limit) => {
    await expect(runWithConcurrency([1], limit, () => Promise.resolve(1))).rejects.toThrow(
      'Concorrência inválida',
    );
  });
});
