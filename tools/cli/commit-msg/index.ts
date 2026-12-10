import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { Command } from '@/tools/cli/context';

import { commitMessageGuide, validateCommitMessage } from '@/tools/commit-message';

export const commitMessageCommand: Command = ({ args, cwd, stderr }) => {
  const [file] = args;

  if (file === undefined) {
    stderr('Informe o arquivo da mensagem de commit (uso: commit-msg <arquivo>).\n');
    return Promise.resolve(1);
  }

  const problems = validateCommitMessage(readFileSync(resolve(cwd, file), 'utf8'));

  if (problems.length > 0) {
    stderr(
      `✖ Mensagem de commit fora do padrão Conventional Commits:\n${problems.map((problem) => `  - ${problem}`).join('\n')}\n\n${commitMessageGuide}\n`,
    );
    return Promise.resolve(1);
  }

  return Promise.resolve(0);
};
