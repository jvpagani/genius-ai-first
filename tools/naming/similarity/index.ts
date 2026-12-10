export interface SimilarPair {
  first: string;
  reason: string;
  second: string;
}

const ignoredTokens = new Set(['brasil', 'grupo']);

const stripAffixes = (value: string): string => {
  const withoutPrefix = value.startsWith('grupo') ? value.slice('grupo'.length) : value;
  return withoutPrefix.endsWith('brasil')
    ? withoutPrefix.slice(0, -'brasil'.length)
    : withoutPrefix;
};

const meaningfulTokens = (slug: string): string[] => {
  const tokens = slug.split('-').filter((token) => !ignoredTokens.has(token));
  return tokens.length === 0 ? slug.split('-') : tokens;
};

export const normalizeClientSlug = (slug: string): string => {
  const joined = meaningfulTokens(slug).join('');
  const stripped = stripAffixes(joined);
  return stripped.length >= 3 ? stripped : joined;
};

const tokenSignature = (slug: string): string => meaningfulTokens(slug).toSorted().join('-');

export const editDistance = (first: string, second: string): number => {
  const rows = first.length + 1;
  const columns = second.length + 1;
  const matrix = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_unused, column) =>
      row === 0 ? column : column === 0 ? row : 0,
    ),
  );
  const cell = (row: number, column: number): number => matrix[row]?.[column] ?? 0;

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const cost = first[row - 1] === second[column - 1] ? 0 : 1;
      const transposed =
        row > 1 &&
        column > 1 &&
        first[row - 1] === second[column - 2] &&
        first[row - 2] === second[column - 1];
      const best = Math.min(
        cell(row - 1, column) + 1,
        cell(row, column - 1) + 1,
        cell(row - 1, column - 1) + cost,
        transposed ? cell(row - 2, column - 2) + 1 : Number.POSITIVE_INFINITY,
      );
      const target = matrix[row];
      if (target !== undefined) {
        target[column] = best;
      }
    }
  }

  return cell(first.length, second.length);
};

const toleranceFor = (length: number): number => (length >= 10 ? 2 : 1);

export const compareClientSlugs = (first: string, second: string): string | undefined => {
  const firstKey = normalizeClientSlug(first);
  const secondKey = normalizeClientSlug(second);

  if (firstKey === secondKey) {
    return `mesmo nome normalizado "${firstKey}"`;
  }

  if (tokenSignature(first) === tokenSignature(second)) {
    return 'mesmas palavras em outra ordem';
  }

  const distance = editDistance(firstKey, secondKey);

  if (distance <= toleranceFor(Math.min(firstKey.length, secondKey.length))) {
    return `grafia quase idêntica (${String(distance)} letra(s) de diferença)`;
  }

  return undefined;
};

export const findSimilarClientSlugs = (slugs: readonly string[]): SimilarPair[] => {
  const sorted = [...new Set(slugs)].toSorted();

  return sorted.flatMap((first, index) =>
    sorted.slice(index + 1).flatMap((second) => {
      const reason = compareClientSlugs(first, second);
      return reason === undefined ? [] : [{ first, reason, second }];
    }),
  );
};
