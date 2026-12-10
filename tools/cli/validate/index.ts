import type { Command } from '@/tools/cli/context';

import { formatIssues } from '@/tools/issue';
import { validateRepository } from '@/tools/repository';

export const validateCommand: Command = async ({ cwd, stderr, stdout }) => {
  const report = await validateRepository(cwd);

  if (report.issues.length > 0) {
    stderr(
      `${formatIssues(report.issues)}\n\n${String(report.issues.length)} problema(s) de estrutura ou metadados.\n`,
    );
    return 1;
  }

  stdout(
    `Estrutura e metadados válidos: ${String(report.clients.length)} cliente(s), ${String(report.plugins.length)} plugin(s).\n`,
  );
  return 0;
};
