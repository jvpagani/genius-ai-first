import { importDirection } from "#tools/checks/import-direction.ts";
import { ruleTester } from "#tools/checks/rule-tester.ts";

const script = "clients/acme/hide-banner-home";

function forbidden(place: string, source: string) {
  return [{ data: { place, source }, messageId: "forbidden" }];
}

ruleTester.run("import-direction", importDirection, {
  invalid: [
    {
      code: 'import { a } from "#ui";',
      errors: forbidden("src/core", "#ui"),
      filename: "src/core/a.ts",
    },
    {
      code: 'import { a } from "#tools/meta/read.ts";',
      errors: forbidden("src/core", "#tools/meta/read.ts"),
      filename: "src/core/a.ts",
    },
    {
      code: 'export * from "#features";',
      errors: forbidden("src/core", "#features"),
      filename: "src/core/index.ts",
    },
    {
      code: 'const a = require("#platform");',
      errors: forbidden("src/core", "#platform"),
      filename: "src/core/a.ts",
    },
    {
      code: 'import { a } from "#platform";',
      errors: forbidden("src/ui", "#platform"),
      filename: "src/ui/a.ts",
    },
    {
      code: 'import { a } from "#features";',
      errors: forbidden("src/ui", "#features"),
      filename: "src/ui/a.ts",
    },
    {
      code: 'import { a } from "#ui";',
      errors: forbidden("src/platform", "#ui"),
      filename: "src/platform/a.ts",
    },
    {
      code: 'import type { A } from "#tools/meta/contract.ts";',
      errors: forbidden("src/features", "#tools/meta/contract.ts"),
      filename: "src/features/a.ts",
    },
    {
      code: 'import { a } from "#clients/acme/client.ts";',
      errors: forbidden("src/features", "#clients/acme/client.ts"),
      filename: "src/features/a.ts",
    },
    {
      code: 'import { a } from "#core";',
      errors: forbidden("src/", "#core"),
      filename: "src/a.ts",
    },
    {
      code: 'import { a } from "#clients/acme/open-chat-home/entry.ts";',
      errors: forbidden(script, "#clients/acme/open-chat-home/entry.ts"),
      filename: `${script}/entry.ts`,
    },
    {
      code: 'import { a } from "#clients/globex/client.ts";',
      errors: forbidden(script, "#clients/globex/client.ts"),
      filename: `${script}/entry.ts`,
    },
    {
      code: 'import { a } from "#clients/globex/hide-banner-home/a.ts";',
      errors: forbidden(script, "#clients/globex/hide-banner-home/a.ts"),
      filename: `${script}/entry.ts`,
    },
    {
      code: "const a = await import(`#clients/${name}/client.ts`);",
      errors: forbidden(script, "#clients/"),
      filename: `${script}/entry.ts`,
    },
    {
      code: "const a = await import(`#clients/acme/${name}/a.ts`);",
      errors: forbidden(script, "#clients/acme/"),
      filename: `${script}/entry.ts`,
    },
    {
      code: 'import type { ScriptMeta } from "#tools/meta/contract.ts";',
      errors: forbidden(script, "#tools/meta/contract.ts"),
      filename: `${script}/entry.ts`,
    },
    {
      code: 'import { lists } from "#tools/meta/validate.ts";',
      errors: [
        {
          data: { source: "#tools/meta/validate.ts" },
          messageId: "typeOnly",
        },
      ],
      filename: `${script}/script.ts`,
    },
    {
      code: 'import { type ScriptMeta } from "#tools/meta/contract.ts";',
      errors: [
        {
          data: { source: "#tools/meta/contract.ts" },
          messageId: "typeOnly",
        },
      ],
      filename: `${script}/script.ts`,
    },
    {
      code: 'import { lists } from "#tools/meta/validate.ts";',
      errors: [
        {
          data: { source: "#tools/meta/validate.ts" },
          messageId: "typeOnly",
        },
      ],
      filename: "clients/acme/client.ts",
    },
    {
      code: 'import { a } from "#core";',
      errors: forbidden("clients/acme/client.ts", "#core"),
      filename: "clients/acme/client.ts",
    },
    {
      code: 'import { a } from "#clients/acme/hide-banner-home/entry.ts";',
      errors: forbidden(
        "clients/acme/client.ts",
        "#clients/acme/hide-banner-home/entry.ts",
      ),
      filename: "clients/acme/client.ts",
    },
    {
      code: 'import { a } from "#clients/acme/client.ts";',
      errors: forbidden("tools ou raiz", "#clients/acme/client.ts"),
      filename: "tools/checks/a.ts",
    },
    {
      code: 'import { a } from "#clients/acme/client.ts";',
      errors: forbidden("tools ou raiz", "#clients/acme/client.ts"),
      filename: "eslint.config.js",
    },
  ],
  valid: [
    {
      code: 'import { a } from "#core/b.ts";\nimport { c } from "#core";\nimport { readFile } from "node:fs";',
      filename: "src/core/a.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#ui/b.ts";',
      filename: "src/ui/a.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#platform/b.ts";',
      filename: "src/platform/a.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#ui";\nimport { c } from "#platform";\nimport { d } from "#features/d.ts";',
      filename: "src/features/a.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#features";\nimport { c } from "#clients/acme/hide-banner-home/parts/c.ts";\nimport client from "#clients/acme/client.ts";',
      filename: `${script}/entry.ts`,
    },
    {
      code: "const a = await import(`#clients/acme/hide-banner-home/parts/${name}.ts`);",
      filename: `${script}/entry.ts`,
    },
    {
      code: 'import { a } from "#clients/acme/hide-banner-home/entry.ts";\nimport { describe } from "vitest";',
      filename: `${script}/entry.test.ts`,
    },
    {
      code: 'import type { ScriptMeta } from "#tools/meta/contract.ts";',
      filename: `${script}/script.ts`,
    },
    {
      code: 'type ScriptMeta = import("#tools/meta/contract.ts").ScriptMeta;',
      filename: `${script}/script.ts`,
    },
    {
      code: 'import type { ClientMeta } from "#tools/meta/contract.ts";',
      filename: "clients/acme/client.ts",
    },
    {
      code: 'export type { ClientMeta } from "#tools/meta/contract.ts";',
      filename: "clients/acme/client.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#tools/meta/read.ts";',
      filename: "tools/checks/a.ts",
    },
    {
      code: 'import { a } from "#tools/checks/a.ts";',
      filename: "eslint.config.js",
    },
    {
      code: 'import { a } from "#unknown/a.ts";\nimport b from "eslint";',
      filename: "src/core/a.ts",
    },
  ],
});
