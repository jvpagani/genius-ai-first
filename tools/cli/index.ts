import { createJiti } from 'jiti';

import type { runCli as RunCli } from '@/tools/cli/router';

const jiti = createJiti(import.meta.url, { tsconfigPaths: true });

const { runCli } = await jiti.import<{ runCli: typeof RunCli }>('@/tools/cli/router');

process.exitCode = await runCli(process.argv.slice(2), {
  cwd: process.cwd(),
  env: process.env,
  stderr: (text) => {
    process.stderr.write(text);
  },
  stdout: (text) => {
    process.stdout.write(text);
  },
});
