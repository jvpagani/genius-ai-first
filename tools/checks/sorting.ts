import { code1 } from "#tools/checks/pipeline-rules.ts";
import { pickRules, type Rules, ruleSet } from "#tools/checks/rule-set.ts";
import type { Linter, Rule, Scope, SourceCode } from "eslint";
import perfectionist from "eslint-plugin-perfectionist";

interface AstNode {
  readonly type: string;
}

type Binding = (identifier: AstNode) => Scope.Variable | undefined;

type FixPolicy = "always" | "never" | GuardedFix;

interface GuardedFix {
  readonly containers: readonly string[];
  readonly safe: (container: AstNode, binding: Binding) => boolean;
}

type Readable = (identifier: AstNode) => boolean;

const moduleBodies = ["Program", "TSModuleBlock"];

const inertGlobals = new Set(["Infinity", "NaN", "undefined"]);

const inertLeaves = new Set([
  "ArrowFunctionExpression",
  "FunctionExpression",
  "Literal",
  "MetaProperty",
  "ThisExpression",
]);

const inertOperators = new Set(["!", "typeof", "void"]);

const numericOperators = new Set(["-", "+", "~"]);

const orderedDefinitions = new Set([
  "ClassDeclaration",
  "TSEnumDeclaration",
  "TSModuleDeclaration",
]);

const plainDeclarations = new Set(["const", "let", "var"]);

const typeWrappers = new Set([
  "TSAsExpression",
  "TSInstantiationExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
  "TSTypeAssertion",
]);

const bigintDigits = /^(?:0[box])?[\da-f]+$/iu;

const fixPolicies: Readonly<Record<string, FixPolicy>> = {
  "sort-array-includes": {
    containers: ["ArrayExpression"],
    safe: hasInertElements,
  },
  "sort-classes": "never",
  "sort-enums": "never",
  "sort-export-attributes": "always",
  "sort-exports": { containers: moduleBodies, safe: hasOneEvaluatedRequest },
  "sort-heritage-clauses": "always",
  "sort-import-attributes": "always",
  "sort-imports": { containers: moduleBodies, safe: hasOneEvaluatedRequest },
  "sort-interfaces": "always",
  "sort-intersection-types": "always",
  "sort-jsx-props": "never",
  "sort-maps": "never",
  "sort-modules": { containers: moduleBodies, safe: hasNoOrderedDefinition },
  "sort-named-exports": "always",
  "sort-named-imports": "always",
  "sort-object-types": "always",
  "sort-objects": "never",
  "sort-sets": "never",
  "sort-switch-case": {
    containers: ["SwitchStatement"],
    safe: hasDistinctLiteralCases,
  },
  "sort-union-types": "always",
  "sort-variable-declarations": {
    containers: ["VariableDeclaration"],
    safe: hasInertDeclarators,
  },
};

export function withSafeFixes(rules: Rules): Rules {
  return Object.fromEntries(
    Object.entries(rules).map(([name, rule]) => {
      const policy = fixPolicies[name];
      if (policy === undefined) {
        throw new Error(
          `A regra de ordem "${name}" não tem política de correção automática em tools/checks/sorting.ts.`,
        );
      }
      return [name, policy === "always" ? rule : guarded(rule, policy)];
    }),
  );
}

export const sortingConfig: Linter.Config = {
  ...ruleSet(
    code1,
    withSafeFixes(pickRules(perfectionist, Object.keys(fixPolicies))),
    { "sort-imports": [{ groups: [] }] },
  ),
  settings: { perfectionist: { type: "alphabetical" } },
};

function bindings(sourceCode: SourceCode): Binding {
  let resolved: Map<unknown, Scope.Variable> | undefined;
  return (identifier) => {
    resolved ??= new Map(
      (sourceCode.scopeManager?.scopes ?? []).flatMap((scope) =>
        scope.references.flatMap((reference): [unknown, Scope.Variable][] =>
          reference.resolved === null
            ? []
            : [[reference.identifier, reference.resolved]],
        ),
      ),
    );
    return resolved.get(identifier);
  };
}

function canFix(
  descriptor: Rule.ReportDescriptor,
  policy: "never" | GuardedFix,
  binding: Binding,
): boolean {
  if (policy === "never" || !("node" in descriptor)) {
    return false;
  }
  const container = containerOf(descriptor.node, policy.containers);
  return container !== undefined && policy.safe(container, binding);
}

function containerOf(
  node: unknown,
  types: readonly string[],
): AstNode | undefined {
  let current = field(node, "parent");
  while (isNode(current)) {
    if (types.includes(current.type)) {
      return current;
    }
    current = field(current, "parent");
  }
  return undefined;
}

function field(node: unknown, key: string): unknown {
  if (typeof node !== "object" || node === null) {
    return undefined;
  }
  const value: unknown = Reflect.get(node, key);
  return value;
}

function guarded(
  rule: Rule.RuleModule,
  policy: "never" | GuardedFix,
): Rule.RuleModule {
  return {
    ...rule,
    create(context) {
      const binding = bindings(context.sourceCode);
      const report = (descriptor: Rule.ReportDescriptor): void => {
        context.report(
          canFix(descriptor, policy, binding)
            ? descriptor
            : { ...descriptor, fix: null },
        );
      };
      return rule.create(
        new Proxy(
          { ...context },
          {
            get(_target, key) {
              if (key === "report") {
                return report;
              }
              const value: unknown = Reflect.get(context, key);
              return value;
            },
          },
        ),
      );
    },
  };
}

function hasDistinctLiteralCases(statement: AstNode): boolean {
  const keys = list(statement, "cases").flatMap((switchCase) => {
    const test = field(switchCase, "test");
    return test === null ? [] : [literalKey(test)];
  });
  return (
    keys.every((key) => key !== undefined) && new Set(keys).size === keys.length
  );
}

function hasInertDeclarators(declaration: AstNode, binding: Binding): boolean {
  const readable = readableOutside(binding, declaration);
  return (
    plainDeclarations.has(String(field(declaration, "kind"))) &&
    list(declaration, "declarations").every((declarator) => {
      const init = field(declarator, "init");
      return (
        field(field(declarator, "id"), "type") === "Identifier" &&
        (init === null || isInert(init, readable))
      );
    })
  );
}

function hasInertElements(array: AstNode, binding: Binding): boolean {
  const readable = readableOutside(binding);
  return list(array, "elements").every(
    (element) => element === null || isInert(element, readable),
  );
}

function hasNoOrderedDefinition(body: AstNode): boolean {
  return list(body, "body").every((statement) => {
    const definition = field(statement, "declaration") ?? statement;
    return !(
      isNode(definition) &&
      orderedDefinitions.has(definition.type) &&
      field(definition, "declare") !== true
    );
  });
}

function hasOneEvaluatedRequest(body: AstNode): boolean {
  return list(body, "body").filter(isEvaluatedRequest).length <= 1;
}

function isEvaluatedRequest(statement: unknown): boolean {
  switch (field(statement, "type")) {
    case "ExportAllDeclaration":
    case "ExportNamedDeclaration":
      return isEvaluatedSource(
        field(statement, "source"),
        field(statement, "exportKind"),
      );
    case "ImportDeclaration":
      return isEvaluatedSource(
        field(statement, "source"),
        field(statement, "importKind"),
      );
    case "TSImportEqualsDeclaration":
      return field(statement, "importKind") !== "type";
    case "VariableDeclaration":
      return list(statement, "declarations").some((declarator) =>
        isRequireCall(field(declarator, "init")),
      );
    default:
      return false;
  }
}

function isEvaluatedSource(source: unknown, kind: unknown): boolean {
  const text = field(source, "value");
  return (
    typeof text === "string" && kind !== "type" && !text.startsWith("node:")
  );
}

function isInert(value: unknown, readable: Readable): boolean {
  if (!isNode(value)) {
    return false;
  }
  if (inertLeaves.has(value.type)) {
    return true;
  }
  if (typeWrappers.has(value.type)) {
    return isInert(field(value, "expression"), readable);
  }
  const inert = (...keys: readonly string[]): boolean =>
    keys.every((key) => isInert(field(value, key), readable));
  switch (value.type) {
    case "ArrayExpression":
      return list(value, "elements").every(
        (element) => element === null || isInert(element, readable),
      );
    case "ConditionalExpression":
      return inert("alternate", "consequent", "test");
    case "Identifier":
      return readable(value);
    case "LogicalExpression":
      return inert("left", "right");
    case "ObjectExpression":
      return list(value, "properties").every(
        (property) =>
          field(property, "type") === "Property" &&
          (field(property, "computed") !== true ||
            isInert(field(property, "key"), readable)) &&
          isInert(field(property, "value"), readable),
      );
    case "TemplateLiteral":
      return list(value, "expressions").length === 0;
    case "UnaryExpression":
      return isInertUnary(
        String(field(value, "operator")),
        field(value, "argument"),
        readable,
      );
    default:
      return false;
  }
}

function isInertUnary(
  operator: string,
  argument: unknown,
  readable: Readable,
): boolean {
  if (inertOperators.has(operator)) {
    return isInert(argument, readable);
  }
  const value = field(argument, "value");
  return (
    numericOperators.has(operator) &&
    field(argument, "type") === "Literal" &&
    (typeof value === "number" || typeof field(argument, "bigint") === "string")
  );
}

function isNode(value: unknown): value is AstNode {
  return typeof field(value, "type") === "string";
}

function isRequireCall(value: unknown): boolean {
  const callee = field(value, "callee");
  return (
    field(value, "type") === "CallExpression" &&
    field(callee, "type") === "Identifier" &&
    field(callee, "name") === "require"
  );
}

function list(node: unknown, key: string): readonly unknown[] {
  const value = field(node, key);
  return Array.isArray(value) ? value : [];
}

function literalKey(test: unknown): string | undefined {
  if (field(test, "type") === "TemplateLiteral") {
    const [quasi, ...rest] = list(test, "quasis");
    const cooked = field(field(quasi, "value"), "cooked");
    return rest.length === 0 && typeof cooked === "string"
      ? `string:${cooked}`
      : undefined;
  }
  if (field(test, "type") !== "Literal" || field(test, "regex") !== undefined) {
    return undefined;
  }
  const bigint = field(test, "bigint");
  if (typeof bigint === "string") {
    return bigintDigits.test(bigint)
      ? `bigint:${BigInt(bigint).toString()}`
      : undefined;
  }
  const value = field(test, "value");
  return `${typeof value}:${String(value)}`;
}

function readableOutside(binding: Binding, declaration?: AstNode): Readable {
  return (identifier) => {
    const variable = binding(identifier);
    if (variable === undefined || variable.defs.length === 0) {
      return inertGlobals.has(String(field(identifier, "name")));
    }
    return !variable.defs.some(
      (definition) => definition.parent === declaration,
    );
  };
}
