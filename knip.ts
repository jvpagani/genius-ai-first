import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  entry: [
    'clients/*/client.ts',
    'clients/*/*/*/{entry,plugin}.{ts,tsx}',
    'globals/*/*/*/{entry,plugin}.{ts,tsx}',
    'tools/eslint/plugin/index.ts',
  ],
  project: ['**/*.{ts,tsx}'],
};

export default config;
