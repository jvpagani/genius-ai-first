import type { ESLint } from 'eslint';

import { layerBoundaries } from '@/tools/eslint/rules/layer-boundaries';
import { noComments } from '@/tools/eslint/rules/no-comments';
import { noRelativeImports } from '@/tools/eslint/rules/no-relative-imports';

export const geniusPlugin: ESLint.Plugin = {
  meta: { name: 'genius' },
  rules: {
    'layer-boundaries': layerBoundaries,
    'no-comments': noComments,
    'no-relative-imports': noRelativeImports,
  },
};
