import { code1 } from "#tools/checks/pipeline-rules.ts";
import { sortingConfig, withSafeFixes } from "#tools/checks/sorting.ts";
import { Linter, type Rule } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

interface Fixed {
  readonly output: string;
  readonly rules: readonly (null | string)[];
}

const linter = new Linter();

const parsing: Linter.Config = {
  files: ["**/*.tsx"],
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
};

function fix(code: string): Fixed {
  const result = linter.verifyAndFix(code, [parsing, sortingConfig], {
    filename: "sample.tsx",
  });
  return {
    output: result.output,
    rules: result.messages.map((message) => message.ruleId),
  };
}

describe("sortingConfig", () => {
  it.each([
    [
      "values with effects in an object",
      "const o = { z: first(), a: second() };\n",
      "code-1/sort-objects",
    ],
    [
      "declarators with effects",
      "let z = first(), a = second();\n",
      "code-1/sort-variable-declarations",
    ],
    [
      "class fields with effects",
      'class C {\n  z = log("z");\n  a = log("a");\n}\n',
      "code-1/sort-classes",
    ],
    [
      "the iteration order of a Set",
      'const s = new Set(["z", "a"]);\n',
      "code-1/sort-sets",
    ],
    [
      "a side effect import among named imports",
      'import { b } from "#core/b.ts";\nimport "#core/side.ts";\nimport { a } from "#core/a.ts";\n',
      "code-1/sort-imports",
    ],
    [
      "the cascade of an inline style",
      'const e = <div style={{ marginTop: "0.5rem", margin: 0 }} />;\n',
      "code-1/sort-objects",
    ],
    [
      "the cascade of a style object",
      'const s = { marginTop: "0.5rem", margin: 0 };\n',
      "code-1/sort-objects",
    ],
    [
      "the iteration order of a Map",
      'const m = new Map([["b", f()], ["a", g()]]);\n',
      "code-1/sort-maps",
    ],
    [
      "JSX props with effects",
      "const v = <A b={f()} a={g()} />;\n",
      "code-1/sort-jsx-props",
    ],
    [
      "the members of an enum",
      'enum E {\n  B = "b",\n  A = "a",\n}\n',
      "code-1/sort-enums",
    ],
    [
      "switch cases that run code",
      "switch (x) {\n  case b():\n    break;\n  case a():\n    break;\n}\n",
      "code-1/sort-switch-case",
    ],
    [
      "switch cases that may be equal",
      "switch (x) {\n  case B:\n    break;\n  case A:\n    break;\n}\n",
      "code-1/sort-switch-case",
    ],
    [
      "re-exports of modules",
      'export * from "#core/b.ts";\nexport * from "#core/a.ts";\n',
      "code-1/sort-exports",
    ],
    [
      "classes with static blocks",
      'class Z {\n  static {\n    log("z");\n  }\n}\nclass Y {\n  static {\n    log("y");\n  }\n}\n',
      "code-1/sort-modules",
    ],
    [
      "array elements with effects",
      "const t = [b(), a()].includes(x);\n",
      "code-1/sort-array-includes",
    ],
    [
      "array elements read from globals",
      "const t = [location, history].includes(x);\n",
      "code-1/sort-array-includes",
    ],
    [
      "declarators that read a sibling",
      "var z = 1,\n  b = 2,\n  a = z;\n",
      "code-1/sort-variable-declarations",
    ],
  ])("keeps the order of %s and still reports it", (_case, code, rule) => {
    const { output, rules } = fix(code);
    expect(output).toBe(code);
    expect(rules).toContain(rule);
  });

  it.each([
    [
      "named imports",
      'import { b, a } from "x";\n',
      'import { a, b } from "x";\n',
    ],
    ["named exports", "export { b, a };\n", "export { a, b };\n"],
    [
      "interface members",
      "interface I {\n  b: 1;\n  a: 2;\n}\n",
      "interface I {\n  a: 2;\n  b: 1;\n}\n",
    ],
    ["union members", 'type U = "b" | "a";\n', 'type U = "a" | "b";\n'],
    [
      "array elements without effects",
      'const t = ["b", "a"].includes(x);\n',
      'const t = ["a", "b"].includes(x);\n',
    ],
    [
      "array elements read from local bindings",
      'const B = "b";\nconst A = "a";\nconst t = [B, A].includes(x);\n',
      'const B = "b";\nconst A = "a";\nconst t = [A, B].includes(x);\n',
    ],
    [
      "declarators without effects",
      "let b = 1,\n  a = () => b;\n",
      "let a = () => b,\n  b = 1;\n",
    ],
    [
      "switch cases with distinct literals",
      'switch (x) {\n  case "b":\n    f();\n    break;\n  case "a":\n    g();\n    break;\n}\n',
      'switch (x) {\n  case "a":\n    g();\n    break;\n  case "b":\n    f();\n    break;\n}\n',
    ],
    [
      "function declarations",
      "function b() {}\nfunction a() {}\n",
      "function a() {}\nfunction b() {}\n",
    ],
    [
      "a type import around the only module that runs",
      'import { b } from "#core/b.ts";\nimport type { A } from "#core/a.ts";\n',
      'import type { A } from "#core/a.ts";\nimport { b } from "#core/b.ts";\n',
    ],
  ])("fixes the order of %s", (_case, code, sorted) => {
    expect(fix(code)).toEqual({ output: sorted, rules: [] });
  });

  it("cites CODE-1 and how to keep the behavior", () => {
    const [message] = linter.verify(
      "const o = { z: first(), a: second() };\n",
      [parsing, sortingConfig],
      { filename: "sample.tsx" },
    );
    expect(message?.message).toBe(
      `CODE-1: Expected "a" to come before "z". Como corrigir: ${code1.fix}`,
    );
    expect(code1.fix).toMatch(/constante/u);
    expect(code1.fix).not.toMatch(/sozinho\./u);
  });
});

describe("withSafeFixes", () => {
  it("refuses an ordering rule without a fix policy", () => {
    const rule: Rule.RuleModule = { create: () => ({}) };
    expect(() => withSafeFixes({ "sort-anything": rule })).toThrow(
      '"sort-anything"',
    );
  });
});
