import type { Linter } from 'eslint';

import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier/flat';
import perfectionist from 'eslint-plugin-perfectionist';
import { defineConfig, globalIgnores } from 'eslint/config';
import { createJiti } from 'jiti';
import tseslint from 'typescript-eslint';

import type { geniusPlugin as GeniusPlugin } from '@/tools/eslint/plugin';

const jiti = createJiti(import.meta.url, { tsconfigPaths: true });

const { geniusPlugin } = await jiti.import<{ geniusPlugin: typeof GeniusPlugin }>(
  '@/tools/eslint/plugin',
);

const config: Linter.Config[] = defineConfig(
  globalIgnores(['.cache/', 'coverage/', 'dist/']),
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      perfectionist.configs['recommended-alphabetical'],
    ],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { genius: geniusPlugin },
    rules: {
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          minimumDescriptionLength: 10,
          'ts-check': false,
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          'ts-nocheck': true,
        },
      ],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      eqeqeq: 'error',
      'genius/layer-boundaries': 'error',
      'genius/no-comments': 'error',
      'genius/no-relative-imports': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  prettierConfig,
);

export default config;
