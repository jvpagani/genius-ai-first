import type { Rule } from 'eslint';

import { relative } from 'node:path';

import { toPosixPath } from '@/tools/architecture/areas';
import { checkImport, isRelativeSpecifier } from '@/tools/architecture/imports';
import { createImportVisitor } from '@/tools/eslint/import-sources';

export const layerBoundaries: Rule.RuleModule = {
  create: (context) => {
    const importer = toPosixPath(relative(context.cwd, context.filename));

    if (importer.startsWith('../') || importer === '..') {
      return {};
    }

    return createImportVisitor(({ node, typeOnly, value }) => {
      if (value === undefined) {
        context.report({ messageId: 'dynamic', node });
        return;
      }

      if (isRelativeSpecifier(value)) {
        return;
      }

      const message = checkImport({ importer, specifier: value, typeOnly });

      if (message !== undefined) {
        context.report({ data: { message }, messageId: 'boundary', node });
      }
    });
  },
  meta: {
    docs: { description: 'Garante a direção de dependências entre camadas (EST-02).' },
    messages: {
      boundary: '{{ message }}',
      dynamic: 'Import dinâmico precisa de caminho literal para validar as camadas (EST-02).',
    },
    schema: [],
    type: 'problem',
  },
};
