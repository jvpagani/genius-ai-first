import { describe, expect, it } from 'vitest';

import { createManifest } from '@/tools/build/manifest';

const artifact = (plugin: string) => ({
  bytes: 10,
  output: `genius/${plugin}.js`,
  plugin,
  sha256: 'abc',
  source: `${plugin}/entry.ts`,
});

describe('createManifest', () => {
  it('é determinístico e ordenado pelo caminho de saída, independentemente da ordem de entrada', () => {
    const first = artifact('globals/produtos/ws/exibir-selo-rodape');
    const second = artifact('clients/acme/sd/exibir-aviso-topo');

    const manifest = createManifest([first, second], undefined);

    expect(createManifest([second, first], undefined)).toBe(manifest);
    expect(JSON.parse(manifest)).toStrictEqual({
      artifacts: [second, first],
      filter: null,
      version: 1,
    });
    expect(manifest.endsWith('}\n')).toBe(true);
  });

  it('registra o filtro de um build parcial', () => {
    expect(JSON.parse(createManifest([], 'clients/acme'))).toMatchObject({
      filter: 'clients/acme',
    });
  });
});
