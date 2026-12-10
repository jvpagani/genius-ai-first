import { parseArgs } from 'node:util';

import type { Command } from '@/tools/cli/context';

import { discoverEntrypoints } from '@/tools/build/entries';
import { formatIssues } from '@/tools/issue';
import { validateRepository } from '@/tools/repository';
import { listRepositoryFiles } from '@/tools/repository/files';
import { createSnippet, originVariable, parseOrigin, resolvePluginFolder } from '@/tools/snippet';

const usage = `Uso: pnpm snippet <pasta-do-plugin|plugin.ts> [--origin <https://dominio>] (ou ${originVariable})`;

const parseSnippetArgs = (args: readonly string[]) =>
  parseArgs({
    allowPositionals: true,
    args: [...args],
    options: { origin: { type: 'string' } },
  });

export const snippetCommand: Command = async ({ args, cwd, env, stderr, stdout }) => {
  let parsed: ReturnType<typeof parseSnippetArgs>;

  try {
    parsed = parseSnippetArgs(args);
  } catch (error) {
    stderr(`${error instanceof Error ? error.message : String(error)}\n${usage}\n`);
    return 1;
  }

  const origin = parseOrigin(parsed.values.origin ?? env[originVariable]);
  const folder = resolvePluginFolder(cwd, parsed.positionals[0]);

  if (parsed.positionals.length > 1 || 'error' in origin || 'error' in folder) {
    const problems = [
      ...('error' in folder ? [folder.error] : []),
      ...('error' in origin ? [origin.error] : []),
      ...(parsed.positionals.length > 1 ? ['Informe apenas um plugin por vez.'] : []),
    ];
    stderr(`${problems.join('\n')}\n${usage}\n`);
    return 1;
  }

  const report = await validateRepository(cwd);
  const clientFile = folder.value.startsWith('clients/')
    ? `clients/${folder.value.split('/')[1] ?? ''}/client.ts`
    : undefined;
  const issues = report.issues.filter(
    ({ path }) =>
      path === clientFile || path === folder.value || path.startsWith(`${folder.value}/`),
  );
  const plugin = report.plugins.find((entry) => entry.folder === folder.value);
  const hasEntry = discoverEntrypoints(listRepositoryFiles(cwd)).some(
    (entry) => entry.folder === folder.value,
  );

  if (issues.length > 0 || plugin === undefined || !hasEntry) {
    const missing = [
      ...(plugin === undefined && issues.length === 0
        ? [{ message: 'plugin.ts não encontrado.', path: folder.value }]
        : []),
      ...(hasEntry ? [] : [{ message: 'entry.ts(x) não encontrado.', path: folder.value }]),
    ];
    stderr(
      `${formatIssues([...issues, ...missing])}\n\nCorrija o plugin antes de gerar o trecho (pnpm validate).\n`,
    );
    return 1;
  }

  if (plugin.metadata.status !== 'active') {
    stderr(`Atenção: o plugin está com status "${plugin.metadata.status}".\n`);
  }

  stdout(`${createSnippet(plugin, origin.value)}\n`);
  return 0;
};
