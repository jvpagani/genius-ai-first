const assertLimit = (limit: number): void => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`Concorrência inválida: ${String(limit)}. Use um inteiro maior que zero.`);
  }
};

export const runWithConcurrency = async <Item, Result>(
  items: readonly Item[],
  limit: number,
  worker: (item: Item) => Promise<Result>,
): Promise<Result[]> => {
  assertLimit(limit);

  const results: Result[] = [];
  let next = 0;

  const lane = async (): Promise<void> => {
    while (next < items.length) {
      const index = next;
      next += 1;
      const item = items[index];
      if (item !== undefined) {
        results[index] = await worker(item);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));

  return results;
};

type Limiter = <Result>(task: () => Promise<Result>) => Promise<Result>;

export const createLimiter = (limit: number): Limiter => {
  assertLimit(limit);

  const waiting: (() => void)[] = [];
  let running = 0;

  return async (task) => {
    if (running < limit) {
      running += 1;
    } else {
      await new Promise<void>((resolve) => {
        waiting.push(resolve);
      });
    }

    try {
      return await task();
    } finally {
      const handOver = waiting.shift();
      if (handOver === undefined) {
        running -= 1;
      } else {
        handOver();
      }
    }
  };
};
