import type { CommandContext } from '@/tools/cli/context';

export interface CapturedIo {
  io: Omit<CommandContext, 'args'>;
  stderr: () => string;
  stdout: () => string;
}

export const captureIo = (
  cwd: string,
  env: Readonly<Record<string, string | undefined>> = {},
): CapturedIo => {
  const errors: string[] = [];
  const outputs: string[] = [];

  return {
    io: {
      cwd,
      env,
      stderr: (text) => {
        errors.push(text);
      },
      stdout: (text) => {
        outputs.push(text);
      },
    },
    stderr: () => errors.join(''),
    stdout: () => outputs.join(''),
  };
};
