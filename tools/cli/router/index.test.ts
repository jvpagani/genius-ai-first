import { afterEach, describe, expect, it } from 'vitest';

import { runCli } from '@/tools/cli/router';
import { captureIo } from '@/tools/testing/command-io';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

describe('runCli', () => {
  it.each([[[]], [['desconhecido']], [['toString']]])(
    'recusa comando inexistente %j listando os disponíveis',
    async (argv) => {
      const captured = captureIo(process.cwd());

      expect(await runCli(argv, captured.io)).toBe(1);
      expect(captured.stderr()).toContain('Use: build, commit-msg, inventory, snippet, validate.');
    },
  );

  it('encaminha o comando com os argumentos restantes', async () => {
    const root = createTemporaryRepository({ '.git/mensagem': 'fix: corrige rodapé\n' });
    const valid = captureIo(root);
    const invalid = captureIo(createTemporaryRepository({ '.git/mensagem': 'corrige rodapé\n' }));

    expect(await runCli(['commit-msg', '.git/mensagem'], valid.io)).toBe(0);
    expect(await runCli(['commit-msg', '.git/mensagem'], invalid.io)).toBe(1);
    expect(await runCli(['validate'], valid.io)).toBe(0);
    expect(valid.stdout()).toContain('Estrutura e metadados válidos');
  });
});
