export const runWithConcurrency = async <Item, Result>(
  items: readonly Item[],
  limit: number,
  worker: (item: Item) => Promise<Result>,
): Promise<Result[]> => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`Concorrência inválida: ${String(limit)}. Use um inteiro maior que zero.`);
  }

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
