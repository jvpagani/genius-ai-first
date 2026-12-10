import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { stylesheetPath } from '@/tools/build/styles';
import { buildCommand } from '@/tools/cli/build';
import { captureIo } from '@/tools/testing/command-io';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const entry = 'clients/acme/sd/exibir-aviso-topo/entry.ts';

const repository = (source: string): string =>
  createTemporaryRepository({
    [entry]: source,
    [stylesheetPath]: readFileSync(join(process.cwd(), stylesheetPath), 'utf8'),
  });

describe('buildCommand', { timeout: 30_000 }, () => {
  it('compila, grava o manifesto e resume o resultado', async () => {
    const captured = captureIo(repository(`console.log('ok');\n`));

    expect(await buildCommand({ ...captured.io, args: ['--concurrency', '1'] })).toBe(0);
    expect(captured.stdout()).toContain('1 entrypoint(s), 1 compilado(s), 0 do cache');
    expect(existsSync(join(captured.io.cwd, 'dist', 'manifest.json'))).toBe(true);
  });

  it('termina com código diferente de zero indicando o entrypoint quebrado', async () => {
    const captured = captureIo(repository('const quebrado = ;\n'));

    expect(await buildCommand({ ...captured.io, args: [] })).toBe(1);
    expect(captured.stderr()).toContain(entry);
    expect(captured.stderr()).toContain('Build falhou');
    expect(existsSync(join(captured.io.cwd, 'dist'))).toBe(false);
  });

  it.each([
    [['--concurrency', '0'], {}],
    [['--concurrency', 'muitos'], {}],
    [[], { GENIUS_BUILD_CONCURRENCY: '-2' }],
    [['--desconhecida'], {}],
  ])('recusa argumentos inválidos %j %j', async (args, env) => {
    const captured = captureIo(repository(`console.log('ok');\n`), env);

    expect(await buildCommand({ ...captured.io, args })).toBe(1);
    expect(captured.stderr()).toContain('Uso: pnpm build');
  });
});
