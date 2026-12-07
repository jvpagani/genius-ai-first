import { publicSurface } from "#tools/checks/public-surface.ts";
import { ruleTester } from "#tools/checks/rule-tester.ts";

function interior(area: string, source: string) {
  return [{ data: { area, source }, messageId: "interior" }];
}

ruleTester.run("public-surface", publicSurface, {
  invalid: [
    {
      code: 'import { a } from "#core/dom/query.ts";',
      errors: interior("core", "#core/dom/query.ts"),
      filename: "src/ui/a.ts",
    },
    {
      code: 'import type { A } from "#ui/button.tsx";',
      errors: interior("ui", "#ui/button.tsx"),
      filename: "src/features/a.ts",
    },
    {
      code: 'export { a } from "#platform/forms.ts";',
      errors: interior("platform", "#platform/forms.ts"),
      filename: "src/features/index.ts",
    },
    {
      code: 'import { a } from "#features/banner/mount.ts";',
      errors: interior("features", "#features/banner/mount.ts"),
      filename: "clients/acme/hide-banner-home/entry.ts",
    },
    {
      code: "const a = await import(`#core/${name}.ts`);",
      errors: interior("core", "#core/"),
      filename: "tools/checks/a.ts",
    },
    {
      code: 'type A = import("#core/a.ts").A;',
      errors: interior("core", "#core/a.ts"),
      filename: "eslint.config.js",
    },
  ],
  valid: [
    {
      code: 'import { a } from "#core/dom/query.ts";\nimport { b } from "#core";',
      filename: "src/core/a.ts",
    },
    {
      code: 'import { a } from "#core";\nimport { b } from "#ui";\nimport { c } from "#platform";\nimport { d } from "#features";',
      filename: "clients/acme/hide-banner-home/entry.ts",
    },
    {
      code: 'import { a } from "#tools/meta/read.ts";\nimport { b } from "#clients/acme/client.ts";\nimport c from "eslint";',
      filename: "tools/checks/a.ts",
    },
  ],
});
