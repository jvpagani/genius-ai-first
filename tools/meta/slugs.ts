const looseLength = 8;

export function similarSlugs(slugs: readonly string[]): [string, string][] {
  const sorted = [...slugs].sort();
  return sorted.flatMap((slug, index) =>
    sorted
      .slice(index + 1)
      .filter((other) => areSimilar(slug, other))
      .map((other): [string, string] => [slug, other]),
  );
}

function areSimilar(first: string, second: string): boolean {
  const a = first.replaceAll("-", "");
  const b = second.replaceAll("-", "");
  const tolerance = Math.min(a.length, b.length) >= looseLength ? 2 : 1;
  return distance(a, b) <= tolerance;
}

function distance(a: string, b: string): number {
  const width = b.length + 1;
  const table = new Array<number>((a.length + 1) * width).fill(0);
  const at = (row: number, column: number): number =>
    table[row * width + column] ?? 0;
  for (let row = 0; row <= a.length; row += 1) {
    for (let column = 0; column <= b.length; column += 1) {
      const swapped =
        row > 1 &&
        column > 1 &&
        a[row - 1] === b[column - 2] &&
        a[row - 2] === b[column - 1];
      table[row * width + column] =
        row === 0 || column === 0
          ? row + column
          : Math.min(
              at(row - 1, column) + 1,
              at(row, column - 1) + 1,
              at(row - 1, column - 1) + (a[row - 1] === b[column - 1] ? 0 : 1),
              swapped ? at(row - 2, column - 2) + 1 : Infinity,
            );
    }
  }
  return at(a.length, b.length);
}
