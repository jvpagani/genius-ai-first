import { describe, expect, it } from 'vitest';

import { discoverEntrypoints, isPluginFolder, outputPathOf } from '@/tools/build/entries';

describe('discoverEntrypoints', () => {
  it('descobre apenas entry.ts(x) na raiz das pastas de plugin, em ordem estável', () => {
    const files = [
      'globals/produtos/ws/exibir-selo-rodape/entry.tsx',
      'clients/acme/sd/exibir-aviso-topo/plugin.ts',
      'clients/acme/sd/exibir-aviso-topo/entry.ts',
      'clients/acme/sd/exibir-aviso-topo/entry.test.ts',
      'clients/acme/sd/exibir-aviso-topo/ler-titulo/index.ts',
      'clients/acme/sd/exibir-aviso-topo/ler-titulo/entry.ts',
      'clients/acme/client.ts',
      'src/plugins/carrossel/entry.ts',
      'src/core/index.ts',
      'tools/build/index.ts',
      'clients/acme/sd/entry.ts',
    ];

    expect(discoverEntrypoints(files)).toStrictEqual([
      {
        folder: 'clients/acme/sd/exibir-aviso-topo',
        output: 'genius/clients/acme/sd/exibir-aviso-topo.js',
        source: 'clients/acme/sd/exibir-aviso-topo/entry.ts',
      },
      {
        folder: 'globals/produtos/ws/exibir-selo-rodape',
        output: 'genius/globals/produtos/ws/exibir-selo-rodape.js',
        source: 'globals/produtos/ws/exibir-selo-rodape/entry.tsx',
      },
    ]);
  });
});

describe('caminho canônico de saída', () => {
  it('espelha a pasta do plugin sob o prefixo público /genius/, sem hash', () => {
    expect(outputPathOf('globals/marcas/fiat/exibir-selo-topo')).toBe(
      'genius/globals/marcas/fiat/exibir-selo-topo.js',
    );
  });

  it.each([
    ['clients/acme/sd/exibir-aviso-topo', true],
    ['globals/marcas/fiat/exibir-selo-topo', true],
    ['clients/acme/sd', false],
    ['clients/acme/sd/exibir-aviso-topo/ler-titulo', false],
    ['src/plugins/carrossel/x', false],
  ])('reconhece %s como pasta de plugin: %s', (folder, expected) => {
    expect(isPluginFolder(folder)).toBe(expected);
  });
});
