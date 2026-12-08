import type { ClientMeta } from "#tools/meta/contract.ts";
import {
  clientProblems,
  isClientMeta,
  listEntryProblems,
  type Lists,
  scriptProblems,
} from "#tools/meta/validate.ts";
import { describe, expect, it } from "vitest";

const sample: Lists = {
  platforms: { "site-builder": "Site Builder", storefront: "Storefront" },
  products: { "lead-form": "Formulário de lead" },
};

const client = {
  brandColors: { primary: "#0a3d62", secondary: "#f5f6fa" },
  channels: ["https://www.acme.com.br"],
  name: "Acme Motors",
  platforms: ["site-builder"],
};

const script = {
  author: "octo-cat",
  date: "2026-12-04",
  description: "Esconde o banner da home.",
  platform: "site-builder",
  product: "lead-form",
  status: "active",
  targetPages: ["/"],
  ticket: "GEN-123",
};

describe("clientProblems", () => {
  it("accepts a client that follows the contract", () => {
    expect(clientProblems(client, sample)).toEqual([]);
    expect(isClientMeta(client, sample)).toBe(true);
  });

  it("refuses a default export that is not an object", () => {
    expect(clientProblems(["a"], sample)).toEqual([
      "o `export default` precisa ser um objeto com os metadados.",
    ]);
    expect(isClientMeta(undefined, sample)).toBe(false);
  });

  it("refuses unknown and missing fields", () => {
    const { name: _, ...rest } = client;
    expect(clientProblems({ ...rest, plataforms: [] }, sample)).toEqual([
      'campo desconhecido "plataforms".',
      'falta o campo "name".',
    ]);
  });

  it("refuses an empty name", () => {
    expect(clientProblems({ ...client, name: " " }, sample)).toEqual([
      '"name" precisa ser um texto não vazio; veio " ".',
    ]);
  });

  it("refuses channels that are not distinct https origins", () => {
    expect(
      clientProblems(
        {
          ...client,
          channels: [
            "http://acme.com.br",
            "https://acme.com.br/ofertas",
            "https://ACME.com.br",
            "https://acme.com.br",
            "https://acme.com.br",
            1,
          ],
        },
        sample,
      ),
    ).toEqual([
      '"channels" precisa ser uma origem https, como https://www.exemplo.com.br; veio "http://acme.com.br".',
      '"channels" precisa ser uma origem https, como https://www.exemplo.com.br; veio "https://acme.com.br/ofertas".',
      '"channels" precisa ser uma origem https, como https://www.exemplo.com.br; veio "https://ACME.com.br".',
      '"channels" precisa ser uma origem https, como https://www.exemplo.com.br; veio 1.',
      '"channels" repete "https://acme.com.br".',
    ]);
    expect(clientProblems({ ...client, channels: [] }, sample)).toEqual([
      '"channels" precisa ser uma lista não vazia.',
    ]);
  });

  it("refuses platforms outside the single list", () => {
    expect(
      clientProblems({ ...client, platforms: ["wordpress"] }, sample),
    ).toEqual([
      '"platforms" tem "wordpress", que não está na lista única em tools/meta/platforms.ts.',
    ]);
    expect(clientProblems(client)).toEqual([
      '"platforms" tem "site-builder", que não está na lista única em tools/meta/platforms.ts.',
    ]);
  });

  it("refuses brand colors out of the format", () => {
    expect(
      clientProblems(
        { ...client, brandColors: { accent: "#fff", Primary: "#0A3D62" } },
        sample,
      ),
    ).toEqual([
      '"brandColors" tem a cor "accent" fora do formato #rrggbb em minúsculas; veio "#fff".',
      '"brandColors" tem o nome "Primary", que precisa ser kebab-case.',
      '"brandColors" tem a cor "Primary" fora do formato #rrggbb em minúsculas; veio "#0A3D62".',
    ]);
    expect(clientProblems({ ...client, brandColors: {} }, sample)).toEqual([
      '"brandColors" precisa ser um objeto com ao menos uma cor.',
    ]);
  });
});

describe("scriptProblems", () => {
  it("accepts a script that follows the contract", () => {
    expect(scriptProblems(script, sample)).toEqual([]);
  });

  it("refuses a ticket out of the format", () => {
    for (const ticket of ["gen-123", "GEN123", "G-1", "GEN-", 123]) {
      expect(scriptProblems({ ...script, ticket }, sample)).toEqual([
        expect.stringMatching(
          /^"ticket" precisa casar \^\[A-Z\]\[A-Z0-9\]\+-\[0-9\]\+\$, como GEN-123; veio /u,
        ),
      ]);
    }
  });

  it("refuses an author that is not a GitHub user", () => {
    for (const author of [
      "-octocat",
      "octo--cat",
      "octo cat",
      "a".repeat(40),
    ]) {
      expect(scriptProblems({ ...script, author }, sample)).toEqual([
        expect.stringMatching(/^"author" precisa ser um usuário do GitHub/u),
      ]);
    }
    expect(
      scriptProblems({ ...script, author: "A".repeat(39) }, sample),
    ).toEqual([]);
  });

  it("refuses an invalid date", () => {
    for (const date of ["2026-02-30", "2026-13-01", "04/12/2026", "2026-1-4"]) {
      expect(scriptProblems({ ...script, date }, sample)).toEqual([
        `"date" precisa ser uma data válida no formato AAAA-MM-DD; veio "${date}".`,
      ]);
    }
    expect(scriptProblems({ ...script, date: "2024-02-29" }, sample)).toEqual(
      [],
    );
  });

  it("refuses an empty description and empty or repeated target pages", () => {
    expect(
      scriptProblems(
        { ...script, description: "", targetPages: ["/", "", "/"] },
        sample,
      ),
    ).toEqual([
      '"description" precisa ser um texto não vazio; veio "".',
      '"targetPages" precisa ser um texto não vazio; veio "".',
      '"targetPages" repete "/".',
    ]);
    expect(scriptProblems({ ...script, targetPages: [] }, sample)).toEqual([
      '"targetPages" precisa ser uma lista não vazia.',
    ]);
  });

  it("refuses platform and product outside the single list", () => {
    expect(
      scriptProblems({ ...script, platform: "wix", product: "chat" }, sample),
    ).toEqual([
      '"platform" tem "wix", que não está na lista única em tools/meta/platforms.ts.',
      '"product" tem "chat", que não está na lista única em tools/meta/products.ts.',
    ]);
  });

  it("refuses a status outside the contract", () => {
    expect(scriptProblems({ ...script, status: "live" }, sample)).toEqual([
      '"status" precisa ser um de active, draft, inactive; veio "live".',
    ]);
  });

  it("refuses a platform the client does not have", () => {
    const owner: ClientMeta = { ...client, platforms: [] };
    expect(
      scriptProblems({ ...script, platform: "storefront" }, sample, owner),
    ).toEqual([
      '"platform" "storefront" não está nas plataformas do client.ts do cliente.',
    ]);
  });
});

describe("listEntryProblems", () => {
  it("accepts kebab-case values with names", () => {
    expect(listEntryProblems("platforms", sample)).toEqual([]);
  });

  it("refuses values out of kebab-case or without name", () => {
    expect(
      listEntryProblems("products", {
        ...sample,
        products: { "": "Vazio", chat: "Chat", "Lead Form": "" },
      }),
    ).toEqual([
      '"" precisa ser kebab-case.',
      '"Lead Form" precisa ser kebab-case.',
      '"Lead Form" precisa de um nome não vazio.',
    ]);
  });

  it("starts with the single lists valid", () => {
    expect(listEntryProblems("platforms")).toEqual([]);
    expect(listEntryProblems("products")).toEqual([]);
  });
});
