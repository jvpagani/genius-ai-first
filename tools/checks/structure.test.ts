import { structureViolations } from "#tools/checks/structure.ts";
import type { TreeEntry } from "#tools/checks/tree.ts";
import { describe, expect, it } from "vitest";

const accepted = [
  ".claude/settings.json",
  ".gitignore",
  "CLAUDE.md",
  "README.md",
  "clients/acme/client.ts",
  "clients/acme/hide-banner-home/entry.ts",
  "clients/acme/hide-banner-home/entry.test.ts",
  "clients/acme/hide-banner-home/parts/banner.tsx",
  "clients/acme/hide-banner-home/script.ts",
  "clients/acme/show-offer-listing/entry.tsx",
  "clients/acme/show-offer-listing/script.ts",
  "clients/acme/show-offer-listing/style.css",
  "docs/facts/forms.md",
  "eslint.config.js",
  "fixtures/acme/home/index.html",
  "fixtures/acme/home/assets/logo.png",
  "package.json",
  "pipeline/rules/code.md",
  "src/core/index.ts",
  "src/features/index.ts",
  "src/platform/index.ts",
  "src/ui/index.ts",
  "src/ui/theme.css",
  "tools/checks/anything.png",
];

function problems(...paths: readonly string[]): string[] {
  return structureViolations(treeOf(...accepted, ...paths)).map(
    (violation) => `${violation.file} ${violation.message}`,
  );
}

function treeOf(...paths: readonly string[]): TreeEntry[] {
  const entries = new Map<string, boolean>();
  for (const path of paths) {
    const parts = path.replace(/\/$/u, "").split("/");
    parts.forEach((_, index) => {
      const prefix = parts.slice(0, index + 1).join("/");
      const directory = index < parts.length - 1 || path.endsWith("/");
      entries.set(prefix, directory || (entries.get(prefix) ?? false));
    });
  }
  return [...entries].map(([path, directory]) => ({ directory, path }));
}

describe("structureViolations", () => {
  it("accepts every entry in its place", () => {
    expect(problems()).toEqual([]);
  });

  it("refuses a root entry outside the closed list", () => {
    expect(problems("notes.txt", "scripts/run.ts")).toEqual([
      expect.stringMatching(
        /^notes\.txt STRUCT-1: "notes\.txt" não está na lista fechada de entradas da raiz\. Como corrigir: /u,
      ),
      expect.stringMatching(/^scripts STRUCT-1: "scripts" não está/u),
    ]);
  });

  it("refuses anything in src besides the four areas", () => {
    expect(problems("src/helpers/a.ts", "src/index.ts")).toEqual([
      expect.stringMatching(
        /^src\/helpers STRUCT-1: Em src\/ só existem as áreas core, features, platform, ui\./u,
      ),
      expect.stringMatching(/^src\/index\.ts STRUCT-1: Em src\/ só existem/u),
    ]);
  });

  it("refuses a file type outside the list of src", () => {
    expect(problems("src/core/logo.png")).toEqual([
      expect.stringMatching(
        /^src\/core\/logo\.png STRUCT-1: Tipo de arquivo fora da lista de src\/ \(\.css, \.ts, \.tsx\)\./u,
      ),
    ]);
  });

  it("refuses a file directly in clients", () => {
    expect(problems("clients/notes.ts")).toEqual([
      expect.stringMatching(
        /^clients\/notes\.ts STRUCT-1: Em clients\/ só ficam pastas de cliente\./u,
      ),
    ]);
  });

  it("refuses a client folder without client.ts", () => {
    expect(
      problems(
        "clients/globex/open-chat-home/entry.ts",
        "clients/globex/open-chat-home/script.ts",
      ),
    ).toEqual([
      expect.stringMatching(
        /^clients\/globex STRUCT-1: Pasta de cliente sem `client\.ts`\./u,
      ),
    ]);
  });

  it("refuses a loose file in the client folder", () => {
    expect(problems("clients/acme/notes.ts")).toEqual([
      expect.stringMatching(
        /^clients\/acme\/notes\.ts STRUCT-1: Na pasta do cliente só ficam `client\.ts` e pastas de script\./u,
      ),
    ]);
  });

  it("refuses a script folder without script.ts or entry", () => {
    expect(problems("clients/acme/open-chat-home/parts/a.ts")).toEqual([
      expect.stringMatching(
        /^clients\/acme\/open-chat-home STRUCT-1: Pasta de script sem `script\.ts`\./u,
      ),
      expect.stringMatching(
        /^clients\/acme\/open-chat-home STRUCT-1: Pasta de script sem `entry\.ts` ou `entry\.tsx`\./u,
      ),
    ]);
  });

  it("refuses a script folder with two entries", () => {
    expect(problems("clients/acme/hide-banner-home/entry.tsx")).toEqual([
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home STRUCT-1: Pasta de script com `entry\.ts` e `entry\.tsx`; fica só um ponto de entrada\./u,
      ),
    ]);
  });

  it("refuses a file type outside the list of clients", () => {
    expect(problems("clients/acme/hide-banner-home/data.json")).toEqual([
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/data\.json STRUCT-1: Tipo de arquivo fora da lista de clients\//u,
      ),
    ]);
  });

  it("refuses fixtures of a client that does not exist", () => {
    expect(problems("fixtures/globex/home/index.html")).toEqual([
      expect.stringMatching(
        /^fixtures\/globex STRUCT-1: "globex" não é cliente existente em clients\/\./u,
      ),
    ]);
  });

  it("refuses fixtures outside a page folder", () => {
    expect(problems("fixtures/acme/index.html", "fixtures/index.html")).toEqual(
      [
        expect.stringMatching(
          /^fixtures\/acme\/index\.html STRUCT-1: Em fixtures\/<cliente>\/ só ficam pastas de página\./u,
        ),
        expect.stringMatching(
          /^fixtures\/index\.html STRUCT-1: Em fixtures\/ só ficam pastas de cliente\./u,
        ),
      ],
    );
  });

  it("refuses a file type outside the list of docs", () => {
    expect(problems("docs/catalog.json")).toEqual([
      expect.stringMatching(
        /^docs\/catalog\.json STRUCT-1: Tipo de arquivo fora da lista de docs\/ \(\.md\)\./u,
      ),
    ]);
  });
});
