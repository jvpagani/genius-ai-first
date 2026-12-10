import { parseArgs } from 'node:util';

import type { Command } from '@/tools/cli/context';

import { filterPlugins, formatInventory, type InventoryFilters } from '@/tools/inventory';
import { formatIssues } from '@/tools/issue';
import { validateRepository } from '@/tools/repository';

const parseFilters = (args: readonly string[]): InventoryFilters =>
  parseArgs({
    args: [...args],
    options: {
      client: { type: 'string' },
      product: { type: 'string' },
      status: { type: 'string' },
    },
  }).values;

export const inventoryCommand: Command = async ({ args, cwd, stderr, stdout }) => {
  let filters: InventoryFilters;

  try {
    filters = parseFilters(args);
  } catch (error) {
    stderr(
      `${error instanceof Error ? error.message : String(error)}\nUso: pnpm inventory [--client <slug>|global:<grupo>/<escopo>] [--product <código>] [--status <status>]\n`,
    );
    return 1;
  }

  const report = await validateRepository(cwd);

  if (report.issues.length > 0) {
    stderr(
      `${formatIssues(report.issues)}\n\nCorrija os metadados antes de gerar o inventário (pnpm validate).\n`,
    );
    return 1;
  }

  stdout(`${formatInventory(filterPlugins(report.plugins, filters))}\n`);
  return 0;
};
