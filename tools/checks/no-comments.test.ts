import { noComments } from "#tools/checks/no-comments.ts";
import { ruleTester } from "#tools/checks/rule-tester.ts";

ruleTester.run("no-comments", noComments, {
  invalid: [
    {
      code: "// explica o código\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "const a = 1; /* bloco */",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/** Documenta a função. */\nexport function f(): void {}",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "const a = <div>{/* em JSX */}</div>;",
      errors: [{ messageId: "comment" }],
      languageOptions: {
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
    },
    {
      code: "// TODO: depois\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "// @ts-ignore\nconst a: number = 'b';",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "// @ts-nocheck\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "// eslint-disable\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: '// <reference types="node" />\nconst a = 1;',
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/* global chrome */\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/* global state lives in window */\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/* globals chrome, browser */\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "/* exported a */\nconst a = 1;",
      errors: [{ messageId: "comment" }],
    },
    {
      code: "// @ts-expect-error\nconst a: number = 'b';",
      errors: [{ messageId: "reasonless" }],
    },
    {
      code: "// @ts-expect-error: --\nconst a: number = 'b';",
      errors: [{ messageId: "reasonless" }],
    },
  ],
  valid: [
    "const a = 1;",
    "const url = 'https://exemplo.com.br//caminho';",
    '/// <reference types="node" />\nconst a = 1;',
    "// @ts-expect-error: a biblioteca tipa errado\nconst a: number = 'b';",
    "// @ts-expect-error a biblioteca tipa errado\nconst a: number = 'b';",
    "// eslint-disable-next-line no-console -- motivo\nconsole.log(1);",
    "console.log(1); // eslint-disable-line no-console",
    "/* eslint-disable no-console */\nconsole.log(1);\n/* eslint-enable no-console */",
    '/* eslint no-console: "off" */\nconsole.log(1);',
  ],
});
