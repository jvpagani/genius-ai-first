import { noRelativeImports } from "#tools/checks/no-relative-imports.ts";
import { ruleTester } from "#tools/checks/rule-tester.ts";

ruleTester.run("no-relative-imports", noRelativeImports, {
  invalid: [
    {
      code: 'import { a } from "./a.ts";',
      errors: [{ data: { source: "./a.ts" }, messageId: "relative" }],
    },
    {
      code: 'import { a } from "../a.ts";',
      errors: [{ data: { source: "../a.ts" }, messageId: "relative" }],
    },
    {
      code: 'import a from ".";',
      errors: [{ data: { source: "." }, messageId: "relative" }],
    },
    {
      code: 'import a from "..";',
      errors: [{ data: { source: ".." }, messageId: "relative" }],
    },
    {
      code: 'import "./style.css";',
      errors: [{ data: { source: "./style.css" }, messageId: "relative" }],
    },
    {
      code: 'import type { A } from "./a.ts";',
      errors: [{ data: { source: "./a.ts" }, messageId: "relative" }],
    },
    {
      code: 'export { a } from "./a.ts";',
      errors: [{ data: { source: "./a.ts" }, messageId: "relative" }],
    },
    {
      code: 'export * from "../b.ts";',
      errors: [{ data: { source: "../b.ts" }, messageId: "relative" }],
    },
    {
      code: 'const m = await import("./x.ts");',
      errors: [{ data: { source: "./x.ts" }, messageId: "relative" }],
    },
    {
      code: "const m = await import(`./${name}.ts`);",
      errors: [{ data: { source: "./" }, messageId: "relative" }],
    },
    {
      code: 'const m = require("../x.cjs");',
      errors: [{ data: { source: "../x.cjs" }, messageId: "relative" }],
    },
    {
      code: 'type T = import("./a.ts").A;',
      errors: [{ data: { source: "./a.ts" }, messageId: "relative" }],
    },
    {
      code: 'import a = require("./a.cjs");',
      errors: [{ data: { source: "./a.cjs" }, messageId: "relative" }],
    },
  ],
  valid: [
    'import { a } from "#core";',
    'import { a } from "#core/a.ts";',
    'import { defineConfig } from "eslint/config";',
    'import data from "#core/data.json" with { type: "json" };',
    'export * from "#ui";',
    'export const path = "./not-an-import";',
    'const m = await import("#features/x.ts");',
    "const m = await import(`#features/${name}.ts`);",
    'const m = require("#tools/x.cjs");',
    'load("./not-an-import");',
    'type T = import("#core/a.ts").A;',
  ],
});
