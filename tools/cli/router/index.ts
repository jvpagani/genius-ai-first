import type { Command, CommandContext } from '@/tools/cli/context';

import { commitMessageCommand } from '@/tools/cli/commit-msg';
import { inventoryCommand } from '@/tools/cli/inventory';
import { validateCommand } from '@/tools/cli/validate';

const commands: Readonly<Record<string, Command>> = {
  'commit-msg': commitMessageCommand,
  inventory: inventoryCommand,
  validate: validateCommand,
};

export const runCli = async (
  argv: readonly string[],
  io: Omit<CommandContext, 'args'>,
): Promise<number> => {
  const [name = '', ...args] = argv;
  const command = Object.hasOwn(commands, name) ? commands[name] : undefined;

  if (command === undefined) {
    io.stderr(`Comando desconhecido "${name}". Use: ${Object.keys(commands).join(', ')}.\n`);
    return 1;
  }

  return command({ ...io, args });
};
