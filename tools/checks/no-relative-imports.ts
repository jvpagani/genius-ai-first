import { importSources } from "#tools/checks/import-sources.ts";
import type { Rule } from "eslint";

const relative = /^\.\.?(?:\/|$)/u;

export const noRelativeImports: Rule.RuleModule = {
  create(context) {
    return importSources((source) => {
      if (relative.test(source.text)) {
        context.report({
          data: { source: source.text },
          messageId: "relative",
          node: source.node,
        });
      }
    });
  },
  meta: {
    messages: {
      relative: 'Import relativo "{{source}}".',
    },
    schema: [],
    type: "problem",
  },
};
