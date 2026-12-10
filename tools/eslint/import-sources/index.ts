import type { Rule } from 'eslint';

interface ImportSource {
  node: Rule.Node;
  typeOnly: boolean;
  value: string | undefined;
}

type SourceExpression = Parameters<NonNullable<Rule.RuleListener['ImportExpression']>>[0]['source'];

type SourceHandler = (source: ImportSource) => void;

const readString = (node: null | SourceExpression | undefined): string | undefined => {
  if (node?.type === 'Literal') {
    return typeof node.value === 'string' ? node.value : undefined;
  }

  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? undefined;
  }

  return undefined;
};

const readUnknownString = (node: unknown): string | undefined =>
  typeof node === 'object' && node !== null && 'value' in node && typeof node.value === 'string'
    ? node.value
    : undefined;

const isTypeExport = (node: object): boolean => 'exportKind' in node && node.exportKind === 'type';

const isTypeImport = (node: object): boolean => 'importKind' in node && node.importKind === 'type';

export const createImportVisitor = (handle: SourceHandler): Rule.RuleListener => ({
  ExportAllDeclaration: (node) => {
    handle({ node, typeOnly: isTypeExport(node), value: readString(node.source) });
  },
  ExportNamedDeclaration: (node) => {
    if (node.source !== null && node.source !== undefined) {
      handle({ node, typeOnly: isTypeExport(node), value: readString(node.source) });
    }
  },
  ImportDeclaration: (node) => {
    handle({ node, typeOnly: isTypeImport(node), value: readString(node.source) });
  },
  ImportExpression: (node) => {
    handle({ node, typeOnly: false, value: readString(node.source) });
  },
  TSImportType: (node: Rule.Node) => {
    handle({
      node,
      typeOnly: true,
      value: 'source' in node ? readUnknownString(node.source) : undefined,
    });
  },
});
