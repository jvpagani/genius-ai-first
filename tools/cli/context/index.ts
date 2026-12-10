export type Command = (context: CommandContext) => Promise<number>;

export interface CommandContext {
  args: readonly string[];
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
  stderr: (text: string) => void;
  stdout: (text: string) => void;
}
