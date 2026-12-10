import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { commitMessageCommand } from '@/tools/cli/commit-msg';
import { captureIo } from '@/tools/testing/command-io';

const folders: string[] = [];

const messageFolder = (message: string): string => {
  const folder = mkdtempSync(join(tmpdir(), 'genius-commit-'));
  folders.push(folder);
  writeFileSync(join(folder, 'COMMIT_EDITMSG'), message);
  return folder;
};

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { force: true, recursive: true });
  }
});

describe('commitMessageCommand', () => {
  it('aceita mensagem válida lendo o arquivo relativo ao diretório atual', async () => {
    const captured = captureIo(messageFolder('feat(clientes): adiciona carrossel\n'));

    expect(await commitMessageCommand({ ...captured.io, args: ['COMMIT_EDITMSG'] })).toBe(0);
    expect(captured.stderr()).toBe('');
  });

  it('bloqueia mensagem inválida explicando o padrão em pt-BR', async () => {
    const captured = captureIo(messageFolder('ajustes finais\n'));

    expect(await commitMessageCommand({ ...captured.io, args: ['COMMIT_EDITMSG'] })).toBe(1);
    expect(captured.stderr()).toContain('fora do padrão Conventional Commits');
    expect(captured.stderr()).toContain('Formato: tipo(escopo opcional)!: descrição em pt-BR');
  });

  it('exige o caminho do arquivo da mensagem', async () => {
    const captured = captureIo(messageFolder(''));

    expect(await commitMessageCommand({ ...captured.io, args: [] })).toBe(1);
    expect(captured.stderr()).toContain('Informe o arquivo da mensagem de commit');
  });
});
