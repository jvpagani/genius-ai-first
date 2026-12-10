import { afterEach, describe, expect, it } from 'vitest';

import { inventoryCommand } from '@/tools/cli/inventory';
import { captureIo } from '@/tools/testing/command-io';
import {
  clientSource,
  createTemporaryRepository,
  pluginSource,
  removeTemporaryRepositories,
} from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const validRepository = (): string =>
  createTemporaryRepository({
    'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
    'clients/grupo-toriba/sd/ocultar-cpf-formulario/entry.ts': 'export {};\n',
    'clients/grupo-toriba/sd/ocultar-cpf-formulario/plugin.ts': pluginSource,
  });

describe('inventoryCommand', () => {
  it('lista os plugins aplicando os filtros recebidos', async () => {
    const captured = captureIo(validRepository());

    expect(await inventoryCommand({ ...captured.io, args: ['--client', 'grupo-toriba'] })).toBe(0);
    expect(captured.stdout()).toContain('ocultar-cpf-formulario');
    expect(captured.stdout()).toContain('1 plugin(s).');
  });

  it('informa quando o filtro não encontra plugins', async () => {
    const captured = captureIo(validRepository());

    expect(await inventoryCommand({ ...captured.io, args: ['--status', 'inactive'] })).toBe(0);
    expect(captured.stdout()).toBe('Nenhum plugin encontrado.\n');
  });

  it('recusa opção desconhecida com orientação de uso', async () => {
    const captured = captureIo(validRepository());

    expect(await inventoryCommand({ ...captured.io, args: ['--cliente', 'x'] })).toBe(1);
    expect(captured.stderr()).toContain('--cliente');
    expect(captured.stderr()).toContain('Uso: pnpm inventory');
  });

  it('exige metadados válidos antes de listar', async () => {
    const captured = captureIo(createTemporaryRepository({ 'rascunho.ts': 'export {};\n' }));

    expect(await inventoryCommand({ ...captured.io, args: [] })).toBe(1);
    expect(captured.stderr()).toContain('Corrija os metadados antes de gerar o inventário');
    expect(captured.stdout()).toBe('');
  });
});
