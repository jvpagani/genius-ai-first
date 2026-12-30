import { describe, expect, it } from 'vitest';

import { findPrefixCollisions, stylePrefixOf } from '@/tools/build/style-prefix';

const entryOf = (folder: string) => ({
  folder,
  output: `genius/${folder}.js`,
  source: `${folder}/entry.ts`,
});

const first = entryOf('clients/acme/sd/exibir-aviso-topo');
const second = entryOf('clients/acme/sd/exibir-aviso-rodape');

describe('stylePrefixOf', () => {
  it('é estável para a mesma pasta e distinto entre pastas', () => {
    expect(stylePrefixOf(first.folder)).toBe(stylePrefixOf(first.folder));
    expect(stylePrefixOf(first.folder)).toMatch(/^tw-[0-9a-z]{12}$/);
    expect(stylePrefixOf(second.folder)).not.toBe(stylePrefixOf(first.folder));
  });
});

describe('findPrefixCollisions', () => {
  it('aponta plugins com o mesmo prefixo e aceita prefixos distintos', () => {
    expect(findPrefixCollisions([first, second])).toStrictEqual([]);

    const [issue, ...others] = findPrefixCollisions([first, second], () => 'tw-igual');

    expect(others).toStrictEqual([]);
    expect(issue?.path).toBe(second.folder);
    expect(issue?.message).toContain(first.folder);
  });
});
