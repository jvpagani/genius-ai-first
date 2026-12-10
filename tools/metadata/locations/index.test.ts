import { describe, expect, it } from 'vitest';

import { validateMetadata } from '@/tools/metadata';
import {
  isClientMetadataFile,
  isMetadataFile,
  isPluginMetadataFile,
} from '@/tools/metadata/locations';

const clientFiles = ['clients/grupo-toriba/client.ts'];

const pluginFiles = [
  'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts',
  'globals/produtos/ws/exibir-selo-rodape/plugin.ts',
  'globals/marcas/fiat/exibir-selo-rodape/plugin.ts',
];

const otherFiles = [
  'client.ts',
  'clients/client.ts',
  'clients/grupo-toriba/sd/client.ts',
  'clients/grupo-toriba/plugin.ts',
  'clients/grupo-toriba/sd/ocultar-cpf-formulario/entry.ts',
  'clients/grupo-toriba/sd/ocultar-cpf-formulario/sub/plugin.ts',
  'globals/produtos/ws/plugin.ts',
  'src/plugins/carrossel/plugin.ts',
  'tools/metadata/plugin.ts',
];

describe('localização dos metadados', () => {
  it('reconhece client.ts e plugin.ts apenas nas posições canônicas', () => {
    expect(clientFiles.every(isClientMetadataFile)).toBe(true);
    expect(pluginFiles.every(isPluginMetadataFile)).toBe(true);
    expect(clientFiles.some(isPluginMetadataFile)).toBe(false);
    expect(pluginFiles.some(isClientMetadataFile)).toBe(false);
    expect(otherFiles.filter(isMetadataFile)).toStrictEqual([]);
  });

  it('faz o validador analisar exatamente os arquivos que o carregador lê', () => {
    const candidates = [...clientFiles, ...pluginFiles, ...otherFiles];
    const loaded = candidates.filter(isMetadataFile);
    const { issues } = validateMetadata(candidates.map((path) => ({ path, value: null })));

    expect([...new Set(issues.map(({ path }) => path))].toSorted()).toStrictEqual(
      loaded.toSorted(),
    );
  });
});
