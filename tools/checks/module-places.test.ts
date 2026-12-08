import { placeOf, targetOf } from "#tools/checks/module-places.ts";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("placeOf", () => {
  it("places a file of an area of src", () => {
    expect(placeOf(root, join(root, "src", "ui", "a.ts"))).toEqual({
      area: "ui",
      kind: "area",
    });
  });

  it("places the client metadata and the files of a script", () => {
    expect(placeOf(root, "clients/acme/client.ts")).toEqual({
      client: "acme",
      kind: "client",
    });
    expect(placeOf(root, "clients/acme/hide-banner-home/script.ts")).toEqual({
      client: "acme",
      kind: "script",
      metadata: true,
      script: "hide-banner-home",
    });
    expect(
      placeOf(root, "clients/acme/hide-banner-home/parts/script.ts"),
    ).toEqual({
      client: "acme",
      kind: "script",
      metadata: false,
      script: "hide-banner-home",
    });
  });

  it("places everything else as tooling", () => {
    expect(placeOf(root, "tools/checks/a.ts")).toEqual({ kind: "tooling" });
    expect(placeOf(root, "eslint.config.js")).toEqual({ kind: "tooling" });
    expect(placeOf(root, "<input>")).toEqual({ kind: "tooling" });
  });
});

describe("targetOf", () => {
  it("tells the public surface from the interior of an area", () => {
    expect(targetOf("#core", true)).toEqual({
      area: "core",
      interior: false,
      kind: "area",
    });
    expect(targetOf("#core/a.ts", true)).toEqual({
      area: "core",
      interior: true,
      kind: "area",
    });
  });

  it("keeps the path inside clients", () => {
    expect(targetOf("#clients/acme/client.ts", true)).toEqual({
      kind: "clients",
      path: "acme/client.ts",
    });
  });

  it("recognizes tools and ignores packages and unknown aliases", () => {
    expect(targetOf("#tools/meta/read.ts", true)).toEqual({ kind: "tools" });
    expect(targetOf("eslint", true)).toBeUndefined();
    expect(targetOf("#unknown/a.ts", true)).toBeUndefined();
  });
});
