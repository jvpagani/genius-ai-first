import { join } from 'node:path';
import { parseArgs } from 'node:util';

import type { Command } from '@/tools/cli/context';

import { buildPlugins, defaultConcurrency, distFolder } from '@/tools/build';
import { manifestFile } from '@/tools/build/manifest';
import { formatIssues } from '@/tools/issue';

const concurrencyVariable = 'GENIUS_BUILD_CONCURRENCY';

const usage = `Uso: pnpm build [--filter <clients/...|globals/...>] [--concurrency <n>] (ou ${concurrencyVariable})`;

const parseConcurrency = (raw: string | undefined): number | undefined => {
  if (raw === undefined || raw.trim() === '') {
    return defaultConcurrency();
  }
  return /^[1-9]\d*$/.test(raw.trim()) ? Number(raw.trim()) : undefined;
};

const parseBuildArgs = (args: readonly string[]) =>
  parseArgs({
    args: [...args],
    options: { concurrency: { type: 'string' }, filter: { type: 'string' } },
  }).values;

export const buildCommand: Command = async ({ args, cwd, env, stderr, stdout }) => {
  let values: ReturnType<typeof parseBuildArgs>;

  try {
    values = parseBuildArgs(args);
  } catch (error) {
    stderr(`${error instanceof Error ? error.message : String(error)}\n${usage}\n`);
    return 1;
  }

  const concurrency = parseConcurrency(values.concurrency ?? env[concurrencyVariable]);

  if (concurrency === undefined) {
    stderr(`Concorrência inválida: use um inteiro maior que zero.\n${usage}\n`);
    return 1;
  }

  const report = await buildPlugins({ concurrency, filter: values.filter, root: cwd });

  if (report.failures.length > 0) {
    stderr(
      `${formatIssues(report.failures)}\n\nBuild falhou em ${String(report.failures.length)} entrypoint(s). Nada foi gravado em ${distFolder}/ nem no manifesto.\n`,
    );
    return 1;
  }

  const reused = report.artifacts.filter(({ cached }) => cached).length;

  stdout(
    `Build concluído: ${String(report.artifacts.length)} entrypoint(s), ${String(report.artifacts.length - reused)} compilado(s), ${String(reused)} do cache. Manifesto: ${join(distFolder, manifestFile).replaceAll('\\', '/')}.\n`,
  );
  return 0;
};
