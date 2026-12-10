import { afterEach, describe, expect, it } from 'vitest';

import { validateCommand } from '@/tools/cli/validate';
import { captureIo } from '@/tools/testing/command-io';
import {
  clientSource,
  createTemporaryRepository,
  pluginSource,
  removeTemporaryRepositories,
} from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

describe('validateCommand', () => {
  it('confirma repositório válido com contagem de clientes e plugins', async () => {
    const captured = captureIo(
      createTemporaryRepository({
        'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
        'clients/grupo-toriba/sd/ocultar-cpf-formulario/entry.ts': 'export {};\n',
        'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts': pluginSource,
      }),
    );

    expect(await validateCommand({ ...captured.io, args: [] })).toBe(0);
    expect(captured.stdout()).toBe('Estrutura e metadados válidos: 1 cliente(s), 1 plugin(s).\n');
    expect(captured.stderr()).toBe('');
  });

  it('falha listando cada problema encontrado', async () => {
    const captured = captureIo(createTemporaryRepository({ 'rascunho.ts': 'export {};\n' }));

    expect(await validateCommand({ ...captured.io, args: [] })).toBe(1);
    expect(captured.stderr()).toContain('✖ rascunho.ts: Arquivo solto na raiz');
    expect(captured.stderr()).toContain('1 problema(s) de estrutura ou metadados.');
    expect(captured.stdout()).toBe('');
  });
});
