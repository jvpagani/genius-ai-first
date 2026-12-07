import { importSources } from "#tools/checks/import-sources.ts";
import { placeOf, targetOf } from "#tools/checks/module-places.ts";
import type { Rule } from "eslint";

export const publicSurface: Rule.RuleModule = {
  create(context) {
    const place = placeOf(context.cwd, context.filename);
    return importSources((source) => {
      const target = targetOf(source.text, source.complete);
      if (
        target?.kind === "area" &&
        target.interior &&
        !(place.kind === "area" && place.area === target.area)
      ) {
        context.report({
          data: { area: target.area, source: source.text },
          messageId: "interior",
          node: source.node,
        });
      }
    });
  },
  meta: {
    messages: {
      interior:
        'Import do interior de src/{{area}} feito de fora dela: "{{source}}". De fora, só "#{{area}}".',
    },
    schema: [],
    type: "problem",
  },
};
