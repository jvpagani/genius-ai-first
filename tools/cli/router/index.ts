import type { Command, CommandContext } from '@/tools/cli/context';

const commands: Readonly<Record<string, () => Promise<Command>>> = {
  build: async () => (await import('@/tools/cli/build')).buildCommand,
  'commit-msg': async () => (await import('@/tools/cli/commit-msg')).commitMessageCommand,
  inventory: async () => (await import('@/tools/cli/inventory')).inventoryCommand,
  snippet: async () => (await import('@/tools/cli/snippet')).snippetCommand,
  validate: async () => (await import('@/tools/cli/validate')).validateCommand,
};

export const runCli = async (
  argv: readonly string[],
  io: Omit<CommandContext, 'args'>,
): Promise<number> => {
  const [name = '', ...args] = argv;
  const load = Object.hasOwn(commands, name) ? commands[name] : undefined;

  if (load === undefined) {
    io.stderr(`Comando desconhecido "${name}". Use: ${Object.keys(commands).join(', ')}.\n`);
    return 1;
  }

  const command = await load();
  return command({ ...io, args });
};
