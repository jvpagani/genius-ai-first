import { metadataViolations } from "#tools/checks/metadata.ts";
import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import type { Lists } from "#tools/meta/validate.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

const sample: Lists = {
  platforms: { "site-builder": "Site Builder", storefront: "Storefront" },
  products: { "lead-form": "Formulário de lead" },
};

const client = {
  brandColors: { primary: "#0a3d62" },
  channels: ["https://www.acme.com.br"],
  name: "Acme Motors",
  platforms: ["site-builder"],
};

const script = {
  author: "octocat",
  date: "2026-12-04",
  description: "Esconde o banner da home.",
  platform: "site-builder",
  product: "lead-form",
  status: "draft",
  targetPages: ["/"],
  ticket: "GEN-123",
};

function clientFile(meta: unknown): string {
  return [
    'import type { ClientMeta } from "#tools/meta/contract.ts";',
    `export default ${JSON.stringify(meta)} satisfies Partial<ClientMeta>;`,
  ].join("\n");
}

async function problems(
  files: Readonly<Record<string, string>>,
  lists: Lists = sample,
): Promise<string[]> {
  const violations = await metadataViolations(await scratchTree(files), lists);
  return violations.map(
    (violation) => `${violation.file} ${violation.message}`,
  );
}

function scriptFile(meta: unknown): string {
  return [
    'import type { ScriptMeta } from "#tools/meta/contract.ts";',
    `export default ${JSON.stringify(meta)} satisfies Partial<ScriptMeta>;`,
  ].join("\n");
}

describe("metadataViolations", () => {
  it("accepts a tree without clients", async () => {
    expect(await problems({ "src/core/index.ts": "" })).toEqual([]);
  });

  it("accepts metadata that follows the contract", async () => {
    expect(
      await problems({
        "clients/acme/client.ts": clientFile(client),
        "clients/acme/hide-banner-home/entry.ts": "",
        "clients/acme/hide-banner-home/script.ts": scriptFile(script),
      }),
    ).toEqual([]);
  });

  it("refuses invalid client metadata", async () => {
    expect(
      await problems({
        "clients/acme/client.ts": clientFile({ ...client, name: "" }),
      }),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/client\.ts STRUCT-4: Metadado inválido: "name" precisa ser um texto não vazio; veio ""\. Como corrigir: siga o contrato de `tools\/meta\/contract\.ts`\./u,
      ),
    ]);
  });

  it("refuses invalid script metadata", async () => {
    expect(
      await problems({
        "clients/acme/client.ts": clientFile(client),
        "clients/acme/hide-banner-home/script.ts": scriptFile({
          ...script,
          date: "2026-02-30",
          ticket: "gen-1",
        }),
      }),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado inválido: "date" precisa ser uma data válida/u,
      ),
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado inválido: "ticket" precisa casar/u,
      ),
    ]);
  });

  it("refuses platform and product outside the single list", async () => {
    expect(
      await problems(
        {
          "clients/acme/client.ts": clientFile(client),
          "clients/acme/hide-banner-home/script.ts": scriptFile(script),
        },
        { platforms: {}, products: {} },
      ),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/client\.ts STRUCT-4: Metadado inválido: "platforms" tem "site-builder", que não está na lista única em tools\/meta\/platforms\.ts\. Como corrigir: .*linha acrescentada à lista única/u,
      ),
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado inválido: "platform" tem "site-builder", que não está/u,
      ),
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado inválido: "product" tem "lead-form", que não está na lista única em tools\/meta\/products\.ts/u,
      ),
    ]);
  });

  it("refuses a script platform the client does not have", async () => {
    expect(
      await problems({
        "clients/acme/client.ts": clientFile(client),
        "clients/acme/hide-banner-home/script.ts": scriptFile({
          ...script,
          platform: "storefront",
        }),
      }),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado inválido: "platform" "storefront" não está nas plataformas do client\.ts do cliente\./u,
      ),
    ]);
  });

  it("refuses metadata that does not load", async () => {
    expect(
      await problems({
        "clients/acme/client.ts": "export const name = 1;",
        "clients/acme/hide-banner-home/script.ts": "throw new Error('x');",
      }),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme\/client\.ts STRUCT-4: Metadado ilegível: falta o `export default`\./u,
      ),
      expect.stringMatching(
        /^clients\/acme\/hide-banner-home\/script\.ts STRUCT-4: Metadado ilegível: não carregou: x/u,
      ),
    ]);
  });

  it("leaves a missing metadata file to STRUCT-1", async () => {
    expect(
      await problems({ "clients/acme/hide-banner-home/entry.ts": "" }),
    ).toEqual([]);
  });

  it("refuses a client slug similar to another", async () => {
    expect(
      await problems({
        "clients/acme-motor/client.ts": clientFile(client),
        "clients/acme-motors/client.ts": clientFile(client),
        "clients/globex/client.ts": clientFile(client),
      }),
    ).toEqual([
      expect.stringMatching(
        /^clients\/acme-motors STRUCT-4: Slug de cliente "acme-motors" parecido com "acme-motor"\. Como corrigir: .*escolha um slug bem diferente\./u,
      ),
    ]);
  });

  it("refuses an invalid entry in the single lists", async () => {
    expect(
      await problems(
        {},
        { platforms: { "Site Builder": "Site Builder" }, products: {} },
      ),
    ).toEqual([
      expect.stringMatching(
        /^tools\/meta\/platforms\.ts STRUCT-4: Lista única inválida: "Site Builder" precisa ser kebab-case\./u,
      ),
    ]);
  });
});
