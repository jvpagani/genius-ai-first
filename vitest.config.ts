import type { ViteUserConfig } from 'vitest/config';

const domTestFiles = [
  'clients/**/*.test.{ts,tsx}',
  'globals/**/*.test.{ts,tsx}',
  'src/**/*.test.{ts,tsx}',
];

const unitTestFiles = ['tools/**/*.test.ts'];

const config: ViteUserConfig = {
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      { extends: true, test: { environment: 'node', include: unitTestFiles, name: 'unit' } },
      { extends: true, test: { environment: 'happy-dom', include: domTestFiles, name: 'dom' } },
    ],
  },
};

export default config;
