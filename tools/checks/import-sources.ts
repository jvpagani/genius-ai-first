import type { Rule } from "eslint";

export interface ImportSource {
  readonly complete: boolean;
  readonly node: Rule.Node;
  readonly text: string;
  readonly typeOnly: boolean;
}

const importParents = new Set([
  "ExportAllDeclaration",
  "ExportNamedDeclaration",
  "ImportDeclaration",
  "ImportExpression",
  "TSExternalModuleReference",
  "TSImportType",
]);

export function importSources(
  onSource: (source: ImportSource) => void,
): Rule.RuleListener {
  return {
    Literal(node) {
      if (typeof node.value === "string" && isImportSource(node)) {
        onSource({
          complete: true,
          node,
          text: node.value,
          typeOnly: isTypeOnly(node),
        });
      }
    },
    TemplateLiteral(node) {
      if (isImportSource(node)) {
        onSource({
          complete: node.expressions.length === 0,
          node,
          text: node.quasis[0]?.value.cooked ?? "",
          typeOnly: false,
        });
      }
    },
  };
}

function hasTypeKind(node: null | Rule.Node): boolean {
  if (node === null) {
    return false;
  }
  return (
    ("importKind" in node && node.importKind === "type") ||
    ("exportKind" in node && node.exportKind === "type")
  );
}

function isImportSource(node: Rule.Node): boolean {
  const parent = node.parent;
  if (parent === null) {
    return false;
  }
  if (parent.type === "CallExpression") {
    return (
      parent.callee.type === "Identifier" &&
      parent.callee.name === "require" &&
      parent.arguments[0] === node
    );
  }
  return importParents.has(parent.type);
}

function isTypeOnly(node: Rule.Node): boolean {
  const parent = node.parent;
  const kind: string | undefined = parent?.type;
  if (kind === "TSImportType") {
    return true;
  }
  if (kind === "TSExternalModuleReference") {
    return hasTypeKind(parent?.parent ?? null);
  }
  return hasTypeKind(parent);
}
