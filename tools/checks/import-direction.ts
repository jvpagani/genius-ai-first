import {
  type ImportSource,
  importSources,
} from "#tools/checks/import-sources.ts";
import {
  describePlace,
  type Place,
  placeOf,
  type Target,
  targetOf,
} from "#tools/checks/module-places.ts";
import { clientMetadataFile } from "#tools/meta/read.ts";
import type { Rule } from "eslint";

type Verdict = "forbidden" | "typeOnly" | undefined;

const areaUses: Readonly<Record<string, readonly string[]>> = {
  core: [],
  features: ["core", "platform", "ui"],
  platform: ["core"],
  ui: ["core"],
};

export const importDirection: Rule.RuleModule = {
  create(context) {
    const place = placeOf(context.cwd, context.filename);
    return importSources((source) => {
      const target = targetOf(source.text, source.complete);
      const verdict =
        target === undefined ? undefined : verdictOf(place, target, source);
      if (verdict !== undefined) {
        context.report({
          data: { place: describePlace(place), source: source.text },
          messageId: verdict,
          node: source.node,
        });
      }
    });
  },
  meta: {
    messages: {
      forbidden:
        'Import contra a direção das dependências: {{place}} → "{{source}}".',
      typeOnly:
        '`client.ts` e `script.ts` importam de tools só tipos: "{{source}}" precisa de `import type`.',
    },
    schema: [],
    type: "problem",
  },
};

function scriptVerdict(
  place: Extract<Place, { kind: "script" }>,
  target: Target,
  source: ImportSource,
): Verdict {
  switch (target.kind) {
    case "area":
      return undefined;
    case "clients": {
      const ownFolder = target.path.startsWith(
        `${place.client}/${place.script}/`,
      );
      const ownClient =
        source.complete &&
        target.path === `${place.client}/${clientMetadataFile}`;
      return ownFolder || ownClient ? undefined : "forbidden";
    }
    case "tools":
      if (!place.metadata) {
        return "forbidden";
      }
      return source.typeOnly ? undefined : "typeOnly";
  }
}

function verdictOf(
  place: Place,
  target: Target,
  source: ImportSource,
): Verdict {
  switch (place.kind) {
    case "area": {
      const uses = areaUses[place.area] ?? [];
      return target.kind === "area" &&
        (target.area === place.area || uses.includes(target.area))
        ? undefined
        : "forbidden";
    }
    case "client":
      if (target.kind !== "tools") {
        return "forbidden";
      }
      return source.typeOnly ? undefined : "typeOnly";
    case "script":
      return scriptVerdict(place, target, source);
    case "tooling":
      return target.kind === "clients" ? "forbidden" : undefined;
  }
}
