import { importDirection } from "#tools/checks/import-direction.ts";
import { noComments } from "#tools/checks/no-comments.ts";
import { noRelativeImports } from "#tools/checks/no-relative-imports.ts";
import {
  code2,
  code3,
  code4,
  struct2,
  struct3,
} from "#tools/checks/pipeline-rules.ts";
import { publicSurface } from "#tools/checks/public-surface.ts";
import { pickRules, ruleSet } from "#tools/checks/rule-set.ts";
import { sortingConfig } from "#tools/checks/sorting.ts";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: [".scratch/", "coverage/", "dist/"] },
  {
    files: ["**/*.{cjs,cts,js,jsx,mjs,mts,ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  sortingConfig,
  ruleSet(code2, { "no-comments": noComments }),
  ruleSet(code3, { "no-relative-imports": noRelativeImports }),
  ruleSet(
    code4,
    pickRules(tseslint.plugin, [
      "no-explicit-any",
      "no-unsafe-argument",
      "no-unsafe-assignment",
      "no-unsafe-call",
      "no-unsafe-member-access",
      "no-unsafe-return",
    ]),
  ),
  ruleSet(struct2, { "import-direction": importDirection }),
  ruleSet(struct3, { "public-surface": publicSurface }),
);
