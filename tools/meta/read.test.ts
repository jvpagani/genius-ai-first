import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import {
  clientMetadataPath,
  listClients,
  loadMetadata,
  scriptMetadataPath,
} from "#tools/meta/read.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

describe("listClients", () => {
  it("lists client folders and their script folders, in order", async () => {
    const root = await scratchTree({
      "clients/acme/client.ts": "",
      "clients/acme/hide-banner-home/script.ts": "",
      "clients/acme/show-offer-listing/": "",
      "clients/globex/": "",
      "clients/notes.ts": "",
    });
    expect(await listClients(root)).toEqual([
      { scripts: ["hide-banner-home", "show-offer-listing"], slug: "acme" },
      { scripts: [], slug: "globex" },
    ]);
  });

  it("finds no client without the clients folder", async () => {
    expect(await listClients(await scratchTree({ "src/": "" }))).toEqual([]);
  });
});

describe("loadMetadata", () => {
  it("builds the paths of the metadata files", () => {
    expect(clientMetadataPath("acme")).toBe("clients/acme/client.ts");
    expect(scriptMetadataPath("acme", "hide-banner-home")).toBe(
      "clients/acme/hide-banner-home/script.ts",
    );
  });

  it("returns the default export, with type-only imports from tools", async () => {
    const root = await scratchTree({
      "clients/acme/client.ts": [
        'import type { ClientMeta } from "#tools/meta/contract.ts";',
        'export default { name: "Acme" } satisfies Partial<ClientMeta>;',
      ].join("\n"),
    });
    expect(await loadMetadata(root, "clients/acme/client.ts")).toEqual({
      state: "loaded",
      value: { name: "Acme" },
    });
  });

  it("tells a missing file apart", async () => {
    const root = await scratchTree({ "clients/acme/": "" });
    expect(await loadMetadata(root, "clients/acme/client.ts")).toEqual({
      state: "missing",
    });
  });

  it("explains a file without default export", async () => {
    const root = await scratchTree({
      "clients/acme/client.ts": 'export const name = "Acme";',
    });
    expect(await loadMetadata(root, "clients/acme/client.ts")).toEqual({
      error: "falta o `export default`.",
      state: "broken",
    });
  });

  it("explains a file that does not load", async () => {
    const root = await scratchTree({
      "clients/acme/client.ts": 'throw new Error("quebrou");',
    });
    expect(await loadMetadata(root, "clients/acme/client.ts")).toEqual({
      error: "não carregou: quebrou",
      state: "broken",
    });
  });
});
