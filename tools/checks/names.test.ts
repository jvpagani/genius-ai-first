import { nameViolations } from "#tools/checks/names.ts";
import { describe, expect, it } from "vitest";

function problems(
  ...entries: readonly (readonly [string, boolean])[]
): string[] {
  return nameViolations(
    entries.map(([path, directory]) => ({ directory, path })),
  ).map((violation) => `${violation.file} ${violation.message}`);
}

describe("nameViolations", () => {
  it("accepts kebab-case folders and files, with dotted parts", () => {
    expect(
      problems(
        ["clients/acme-motors", true],
        ["clients/acme-motors/hide-banner-home", true],
        ["clients/acme-motors/hide-banner-home/entry.test.ts", false],
        ["eslint.config.js", false],
        ["pnpm-lock.yaml", false],
        ["src/core/v2", true],
        ["src/core/x.d.ts", false],
      ),
    ).toEqual([]);
  });

  it("accepts the names imposed by tools", () => {
    expect(
      problems(
        [".claude", true],
        [".claude/settings.json", false],
        [".gitignore", false],
        [".node-version", false],
        ["CLAUDE.md", false],
        ["docs/README.md", false],
      ),
    ).toEqual([]);
  });

  it("refuses names out of kebab-case", () => {
    expect(
      problems(
        ["src/core/BadName.ts", false],
        ["src/core/bad_name.ts", false],
        ["src/core/bad--name.ts", false],
        ["src/core/-bad.ts", false],
        ["src/core/bad name.ts", false],
        ["src/core/Test", true],
        ["src/core/a.TS", false],
        ["tools/README.txt", false],
      ),
    ).toEqual([
      expect.stringMatching(
        /^src\/core\/BadName\.ts CODE-5: "BadName\.ts" fora do padrão: ASCII, minúsculas e kebab-case em cada parte separada por ponto\. Como corrigir: /u,
      ),
      expect.stringMatching(/^src\/core\/bad_name\.ts CODE-5: /u),
      expect.stringMatching(/^src\/core\/bad--name\.ts CODE-5: /u),
      expect.stringMatching(/^src\/core\/-bad\.ts CODE-5: /u),
      expect.stringMatching(/^src\/core\/bad name\.ts CODE-5: /u),
      expect.stringMatching(
        /^src\/core\/Test CODE-5: "Test" fora do padrão: ASCII, minúsculas e kebab-case\. /u,
      ),
      expect.stringMatching(/^src\/core\/a\.TS CODE-5: /u),
      expect.stringMatching(/^tools\/README\.txt CODE-5: /u),
    ]);
  });

  it("refuses a dot name outside the root entries imposed by tools", () => {
    expect(
      problems(
        [".claude/Bad_Name.md", false],
        [".editorconfig", false],
        ["clients/acme/.X_Y", true],
        ["clients/acme/.hide-banner", true],
        ["src/.gitignore", false],
        ["src/core/.Weird_Name.ts", false],
      ),
    ).toEqual([
      expect.stringMatching(
        /^\.claude\/Bad_Name\.md CODE-5: "Bad_Name\.md" fora do padrão/u,
      ),
      expect.stringMatching(/^\.editorconfig CODE-5: "\.editorconfig" fora/u),
      expect.stringMatching(/^clients\/acme\/\.X_Y CODE-5: "\.X_Y" fora/u),
      expect.stringMatching(
        /^clients\/acme\/\.hide-banner CODE-5: "\.hide-banner" fora/u,
      ),
      expect.stringMatching(/^src\/\.gitignore CODE-5: "\.gitignore" fora/u),
      expect.stringMatching(
        /^src\/core\/\.Weird_Name\.ts CODE-5: "\.Weird_Name\.ts" fora/u,
      ),
    ]);
  });

  it("refuses names outside ASCII", () => {
    expect(problems(["src/ui/ação.ts", false])).toEqual([
      expect.stringMatching(/^src\/ui\/ação\.ts CODE-5: /u),
    ]);
  });

  it("refuses a dot in a folder name", () => {
    expect(problems(["src/ui/button.parts", true])).toEqual([
      expect.stringMatching(/^src\/ui\/button\.parts CODE-5: /u),
    ]);
  });

  it("refuses a script folder with less than three parts", () => {
    expect(
      problems(
        ["clients/acme/banner", true],
        ["clients/acme/hide-banner", true],
        ["clients/acme/hide-banner/entry.ts", false],
      ),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/banner CODE-5: Pasta de script "banner" fora de ação-elemento-local: precisa de 3 partes ou mais\. Como corrigir: /u,
      ),
      expect.stringMatching(
        /^clients\/acme\/hide-banner CODE-5: Pasta de script/u,
      ),
    ]);
  });
});
