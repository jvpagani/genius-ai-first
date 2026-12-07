import {
  commitMessageProblems,
  commitMessageViolations,
  splitNames,
  touchedClients,
} from "#tools/checks/commit-message.ts";
import { formatViolation } from "#tools/checks/report.ts";
import { describe, expect, it } from "vitest";

const clients = ["acme", "beta", "globex"];

const clientFiles = [
  "clients/acme/client.ts",
  "clients/beta/hide-banner-home/entry.ts",
];

function problems(message: string, files: readonly string[] = []): string[] {
  return commitMessageProblems(message, files, clients);
}

describe("commitMessageProblems", () => {
  it("accepts every type, with or without a free kebab-case scope", () => {
    expect(
      [
        "chore: atualiza dependências",
        "docs(readme): explica os hooks",
        "feat: cria a checagem",
        "fix(commit-message): aceita corpo livre",
        "refactor(core): extrai a função",
        "test: cobre o formato",
      ].flatMap((message) => problems(message, ["src/core/index.ts"])),
    ).toEqual([]);
  });

  it("accepts a free body and footer and skips git comments", () => {
    expect(
      problems(
        [
          "# Please enter the commit message",
          "",
          "feat: cria a checagem",
          "",
          "Corpo livre: qualquer coisa (até fora do formato).",
          "Refs: GEN-123",
          "# ------------------------ >8 ------------------------",
          "diff --git a/x b/x",
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("refuses an empty message and a header outside the format", () => {
    expect(problems("# só comentário\n\n")).toEqual([
      "Mensagem de commit vazia.",
    ]);
    expect(
      [
        "cria a checagem",
        "feat:cria a checagem",
        "feat(): cria a checagem",
        "feat!: cria a checagem",
        "feat: ",
      ].flatMap((message) => problems(message)),
    ).toEqual([
      'Cabeçalho "cria a checagem" fora do formato `tipo(escopo): descrição` ou `tipo: descrição`.',
      expect.stringMatching(/^Cabeçalho "feat:cria a checagem" fora/u),
      expect.stringMatching(/^Escopo "" fora de kebab-case\./u),
      expect.stringMatching(/^Cabeçalho "feat!: cria a checagem" fora/u),
      expect.stringMatching(/^Cabeçalho "feat:" fora/u),
    ]);
  });

  it("refuses a type outside the list", () => {
    expect(problems("feature: cria a checagem")).toEqual([
      'Tipo "feature" fora da lista: chore, docs, feat, fix, refactor, test.',
    ]);
    expect(problems("Feat: cria a checagem")).toEqual([
      expect.stringMatching(/^Tipo "Feat" fora da lista/u),
    ]);
  });

  it("refuses a free scope outside kebab-case", () => {
    expect(problems("fix(Commit_Message): corrige")).toEqual([
      'Escopo "Commit_Message" fora de kebab-case.',
    ]);
  });

  it("accepts a scope that lists exactly the touched clients", () => {
    expect(
      [
        "feat(acme,beta): esconde o banner",
        "feat(beta,acme): esconde o banner",
      ].flatMap((message) => problems(message, [...clientFiles, "README.md"])),
    ).toEqual([]);
  });

  it("accepts a touched client that the commit removes", () => {
    expect(
      problems("chore(gone): remove o cliente", ["clients/gone/client.ts"]),
    ).toEqual([]);
  });

  it("accepts a scope with distinct existing clients when the index touches none", () => {
    expect(
      commitMessageViolations(
        ".git/COMMIT_EDITMSG",
        "feat(acme,beta): ajusta\n",
        [],
        ["acme", "beta"],
      ),
    ).toEqual([]);
  });

  it("refuses an unknown or repeated slug in a list scope when the index touches none", () => {
    expect(problems("feat(acme,ghost): ajusta")).toEqual([
      '"ghost" no escopo não é cliente existente em clients/.',
    ]);
    expect(problems("feat(acme,acme): ajusta")).toEqual([
      '"acme" repetido no escopo.',
    ]);
  });

  it("refuses a commit that touches clients without scope", () => {
    expect(problems("feat: esconde o banner", clientFiles)).toEqual([
      "O commit toca clients/acme, clients/beta: o escopo é obrigatório e lista esses clientes.",
    ]);
  });

  it("refuses a scope that does not list exactly the touched clients", () => {
    expect(
      problems("feat(acme,ghost,globex,acme, beta): esconde", clientFiles),
    ).toEqual([
      '"ghost" no escopo não é cliente existente em clients/.',
      '"globex" no escopo, mas o commit não toca clients/globex.',
      '"acme" repetido no escopo.',
      '" beta" no escopo fora de kebab-case.',
      "O commit toca clients/beta, que falta no escopo.",
    ]);
  });
});

describe("commitMessageViolations", () => {
  it("cites the format and how to fix", () => {
    expect(
      commitMessageViolations(
        ".git/COMMIT_EDITMSG",
        "feat(ghost): esconde",
        ["clients/acme/client.ts"],
        clients,
      ).map(formatViolation),
    ).toEqual([
      expect.stringMatching(
        /^\.git\/COMMIT_EDITMSG Formato de commit: "ghost" no escopo não é cliente existente em clients\/\. Como corrigir: escreva o cabeçalho como `tipo\(escopo\): descrição`/u,
      ),
      expect.stringMatching(
        /^\.git\/COMMIT_EDITMSG Formato de commit: O commit toca clients\/acme, que falta no escopo\./u,
      ),
    ]);
  });
});

describe("splitNames", () => {
  it("splits the NUL separated names of git", () => {
    expect(splitNames("clients/acme/client.ts\0README.md\0")).toEqual([
      "clients/acme/client.ts",
      "README.md",
    ]);
    expect(splitNames("")).toEqual([]);
  });
});

describe("touchedClients", () => {
  it("lists the client slugs of the files, once and in order", () => {
    expect(
      touchedClients([
        "clients/beta/a/entry.ts",
        "clients/acme/client.ts",
        "clients/beta/client.ts",
        "clients/loose.ts",
        "fixtures/acme/home/index.html",
        "src/core/index.ts",
      ]),
    ).toEqual(["acme", "beta"]);
  });
});
