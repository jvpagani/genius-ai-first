import type { Rule } from 'eslint';

import { isRelativeSpecifier } from '@/tools/architecture/imports';
import { createImportVisitor } from '@/tools/eslint/import-sources';

export const noRelativeImports: Rule.RuleModule = {
  create: (context) =>
    createImportVisitor(({ node, value }) => {
      if (value !== undefined && isRelativeSpecifier(value)) {
        context.report({ data: { value }, messageId: 'relative', node });
      }
    }),
  meta: {
    docs: { description: 'Proíbe imports relativos ou por caminho de arquivo (BAS-07).' },
    messages: {
      relative: 'Import relativo "{{ value }}" é proibido. Use o alias da camada (BAS-07).',
    },
    schema: [],
    type: 'problem',
  },
};
