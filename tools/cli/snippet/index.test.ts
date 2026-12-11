import { afterEach, describe, expect, it } from 'vitest';

import { snippetCommand } from '@/tools/cli/snippet';
import { captureIo } from '@/tools/testing/command-io';
import {
  clientSource,
  createTemporaryRepository,
  pluginSource,
  removeTemporaryRepositories,
} from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const folder = 'clients/grupo-toriba/sd/ocultar-cpf-formulario';

const repository = (files: Readonly<Record<string, string>> = {}): string =>
  createTemporaryRepository({
    [`${folder}/entry.ts`]: 'export {};\n',
    [`${folder}/plugin.ts`]: pluginSource,
    'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
    ...files,
  });

describe('snippetCommand', () => {
  it('imprime o comentário de rastreio e a tag a partir do plugin.ts', async () => {
    const captured = captureIo(repository());

    expect(
      await snippetCommand({
        ...captured.io,
        args: [`${folder}/plugin.ts`, '--origin', 'https://cdn.exemplo.com'],
      }),
    ).toBe(0);
    expect(captured.stdout()).toContain('Chamado: GEN-1');
    expect(captured.stdout()).toContain('Descrição: Oculta o CPF.');
    expect(captured.stdout()).toContain(
      `<script defer src="https://cdn.exemplo.com/genius/${folder}.js"></script>`,
    );
    expect(captured.stderr()).toBe('');
  });

  it('lê a origem da variável de ambiente e dá prioridade à flag', async () => {
    const fromEnv = captureIo(repository(), { GENIUS_CDN_ORIGIN: 'https://env.exemplo.com' });
    const fromFlag = captureIo(repository(), { GENIUS_CDN_ORIGIN: 'https://env.exemplo.com' });

    expect(await snippetCommand({ ...fromEnv.io, args: [folder] })).toBe(0);
    expect(
      await snippetCommand({
        ...fromFlag.io,
        args: [folder, '--origin', 'https://cdn.exemplo.com'],
      }),
    ).toBe(0);
    expect(fromEnv.stdout()).toContain('src="https://env.exemplo.com/genius/');
    expect(fromFlag.stdout()).toContain('src="https://cdn.exemplo.com/genius/');
  });

  it.each([
    [[], 'Informe a origem'],
    [['--origin', 'http://cdn.exemplo.com'], 'precisa usar https://'],
    [['--origin', 'https://cdn.exemplo.com/genius'], 'sem caminho'],
  ])('falha sem origem válida (%j)', async (extra, expected) => {
    const captured = captureIo(repository());

    expect(await snippetCommand({ ...captured.io, args: [folder, ...extra] })).toBe(1);
    expect(captured.stderr()).toContain(expected);
    expect(captured.stdout()).toBe('');
  });

  it('não repete credenciais da origem recusada no stderr', async () => {
    const captured = captureIo(repository(), {
      GENIUS_CDN_ORIGIN: ['https://', 'usuario', ':', 'segredo', '@cdn.exemplo.com'].join(''),
    });

    expect(await snippetCommand({ ...captured.io, args: [folder] })).toBe(1);
    expect(captured.stderr()).toContain('usuário ou senha');
    expect(captured.stderr()).not.toMatch(/usuario|segredo/);
  });

  it('falha para plugin.ts inválido, plugin inexistente ou sem entrypoint', async () => {
    const invalid = captureIo(
      repository({
        [`${folder}/plugin.ts`]: pluginSource.replace("ticket: 'GEN-1'", "ticket: ''"),
      }),
    );
    const missing = captureIo(repository());
    const withoutEntry = captureIo(
      createTemporaryRepository({
        [`${folder}/plugin.ts`]: pluginSource,
        'clients/grupo-toriba/client.ts': clientSource('toriba.com.br'),
      }),
    );
    const args = ['--origin', 'https://cdn.exemplo.com'];

    expect(await snippetCommand({ ...invalid.io, args: [folder, ...args] })).toBe(1);
    expect(
      await snippetCommand({
        ...missing.io,
        args: ['clients/grupo-toriba/sd/exibir-aviso-topo', ...args],
      }),
    ).toBe(1);
    expect(await snippetCommand({ ...withoutEntry.io, args: [folder, ...args] })).toBe(1);
    expect(invalid.stderr()).toContain('ticket');
    expect(missing.stderr()).toContain('plugin.ts não encontrado');
    expect(withoutEntry.stderr()).toContain('entry.ts(x) não encontrado');
  });

  it('recusa caminho que não é pasta de plugin', async () => {
    const captured = captureIo(repository());

    expect(
      await snippetCommand({
        ...captured.io,
        args: ['clients/grupo-toriba', '--origin', 'https://a.com'],
      }),
    ).toBe(1);
    expect(captured.stderr()).toContain('não é uma pasta de plugin');
  });

  it('avisa quando o plugin não está ativo', async () => {
    const captured = captureIo(
      repository({ [`${folder}/plugin.ts`]: pluginSource.replace("'active'", "'draft'") }),
    );

    expect(
      await snippetCommand({ ...captured.io, args: [folder, '--origin', 'https://a.com'] }),
    ).toBe(0);
    expect(captured.stderr()).toContain('status "draft"');
  });
});
