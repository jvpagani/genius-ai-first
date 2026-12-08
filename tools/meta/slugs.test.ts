import { similarSlugs } from "#tools/meta/slugs.ts";
import { describe, expect, it } from "vitest";

describe("similarSlugs", () => {
  it("accepts slugs that are far apart", () => {
    expect(
      similarSlugs([
        "acme-motors",
        "bmw-rj",
        "bmw-sp",
        "globex",
        "toyota-americana",
        "toyota-campinas",
      ]),
    ).toEqual([]);
  });

  it("finds slugs equal apart from hyphens", () => {
    expect(similarSlugs(["honda-motos", "hondamotos"])).toEqual([
      ["honda-motos", "hondamotos"],
    ]);
  });

  it("finds slugs one edit apart", () => {
    expect(similarSlugs(["fiat-sul", "fiat-sol"])).toEqual([
      ["fiat-sol", "fiat-sul"],
    ]);
    expect(similarSlugs(["acme", "acne"])).toEqual([["acme", "acne"]]);
  });

  it("finds swapped letters", () => {
    expect(similarSlugs(["acme-motors", "acme-motros"])).toEqual([
      ["acme-motors", "acme-motros"],
    ]);
  });

  it("allows two edits only between long slugs", () => {
    expect(similarSlugs(["toyota-sorocaba", "toyota-sorocaba-sp"])).toEqual([
      ["toyota-sorocaba", "toyota-sorocaba-sp"],
    ]);
    expect(similarSlugs(["kia-sul", "kia-sp"])).toEqual([]);
  });

  it("reports every similar pair once", () => {
    expect(similarSlugs(["acme-b", "acme-a", "acme-c"])).toEqual([
      ["acme-a", "acme-b"],
      ["acme-a", "acme-c"],
      ["acme-b", "acme-c"],
    ]);
  });
});
