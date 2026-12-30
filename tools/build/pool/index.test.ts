import { describe, expect, it } from 'vitest';

import { createLimiter, runWithConcurrency } from '@/tools/build/pool';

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

describe('createLimiter', () => {
  it('soma chamadas independentes no mesmo teto e preserva cada resultado', async () => {
    const limited = createLimiter(3);
    let running = 0;
    let peak = 0;
    const call = (value: number) =>
      limited(async () => {
        running += 1;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setTimeout(resolve, 1));
        running -= 1;
        return value;
      });

    const batches = await Promise.all(
      [0, 10, 20].map((base) => Promise.all([1, 2, 3, 4].map((step) => call(base + step)))),
    );

    expect(peak).toBe(3);
    expect(batches).toStrictEqual([
      [1, 2, 3, 4],
      [11, 12, 13, 14],
      [21, 22, 23, 24],
    ]);
  });

  it('propaga a falha e libera a vaga para as próximas tarefas', async () => {
    const limited = createLimiter(1);

    const failed = limited(() => Promise.reject(new Error('falhou')));
    const waiting = limited(() => Promise.resolve('ok'));

    await expect(failed).rejects.toThrow('falhou');
    expect(await waiting).toBe('ok');
    expect(await limited(() => Promise.resolve('livre'))).toBe('livre');
  });

  it('recusa limite inválido', () => {
    expect(() => createLimiter(0)).toThrow('Concorrência inválida');
  });
});
