import { afterEach, describe, expect, it } from 'vitest';

import { validateRepository } from '@/tools/repository';
import {
  clientSource,
  createTemporaryRepository as createRepository,
  pluginSource,
  removeTemporaryRepositories,
} from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

describe('validateRepository', () => {
  it('carrega client.ts e plugin.ts reais e aceita repositório coerente', async () => {
    const root = createRepository({
      '.gitignore': 'node_modules/\n',
      'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
      'clients/grupo-toriba/sd/ocultar-cpf-formulario/entry.ts': 'export {};\n',
      'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts': pluginSource,
      'node_modules/pacote/index.js': 'module.exports = 1;\n',
    });

    const report = await validateRepository(root);

    expect(report.issues).toStrictEqual([]);
    expect(report.plugins.map(({ folder }) => folder)).toStrictEqual([
      'clients/grupo-toriba/sd/ocultar-cpf-formulario',
    ]);
  });

  it('reporta estrutura, carga e similaridade juntos', async () => {
    const root = createRepository({
      'clients/grupo-remotors/client.ts': clientSource('grupo-remotors.com.br'),
      'clients/remotors/client.ts': clientSource('remotors.com.br'),
      'clients/remotors/sd/ocultar-cpf-formulario/entry.ts': 'export {};\n',
      'clients/remotors/sd/ocultar-cpf-formulario/plugin.ts': 'export const plugin = 1;\n',
      'rascunho.ts': 'export {};\n',
    });

    const messages = (await validateRepository(root)).issues.map(({ path }) => path);

    expect(messages).toStrictEqual([
      'rascunho.ts',
      'clients/remotors/sd/ocultar-cpf-formulario/plugin.ts',
      'clients/grupo-remotors/client.ts',
    ]);
  });

  it('reporta arquivo de metadados que não carrega', async () => {
    const root = createRepository({
      'clients/grupo-toriba/client.ts': 'export default {',
    });

    const [issue] = (await validateRepository(root)).issues;

    expect(issue?.path).toBe('clients/grupo-toriba/client.ts');
    expect(issue?.message).toContain('Falha ao carregar');
  });

  it('aceita unidades internas do plugin e recusa arquivo solto ao lado delas', async () => {
    const folder = 'clients/grupo-toriba/sd/ocultar-cpf-formulario';
    const root = createRepository({
      [`${folder}/entry.ts`]: 'export {};\n',
      [`${folder}/mascarar-cpf/index.test.ts`]: 'export {};\n',
      [`${folder}/mascarar-cpf/index.ts`]: 'export {};\n',
      [`${folder}/mascarar-cpf/utils.ts`]: 'export {};\n',
      [`${folder}/plugin.ts`]: pluginSource,
      'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
    });

    const issues = (await validateRepository(root)).issues.map(({ path }) => path);

    expect(issues).toStrictEqual([`${folder}/mascarar-cpf/utils.ts`]);
  });
});
