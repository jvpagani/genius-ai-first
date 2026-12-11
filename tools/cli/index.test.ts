import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const entry = join(process.cwd(), 'tools', 'cli', 'index.ts');

const run = (cwd: string, args: readonly string[]) =>
  spawnSync(process.execPath, [entry, ...args], { cwd, encoding: 'utf8' });

describe('ponto de entrada dos comandos', { timeout: 20_000 }, () => {
  it('executa com Node puro e devolve o código de saída do comando', () => {
    const root = createTemporaryRepository({
      '.git/ok.txt': 'docs(readme): explica a instalação\n',
      '.git/ruim.txt': 'Atualiza README\n',
    });

    expect(run(root, ['validate'])).toMatchObject({ status: 0 });
    expect(run(root, ['commit-msg', '.git/ok.txt'])).toMatchObject({ status: 0 });
    expect(run(root, ['commit-msg', '.git/ruim.txt']).status).toBe(1);
    expect(run(root, ['commit-msg', '.git/ruim.txt']).stderr).toContain('Conventional Commits');
  });

  it('falha com orientação para comando desconhecido', () => {
    const result = run(process.cwd(), ['publicar']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Comando desconhecido "publicar"');
  });
});
