import { code3, explain } from "#tools/checks/pipeline-rules.ts";
import { formatViolation, rootPath } from "#tools/checks/report.ts";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("explain", () => {
  it("cites the rule id and how to fix", () => {
    expect(explain(code3, "Problema.")).toBe(
      `CODE-3: Problema. Como corrigir: ${code3.fix}`,
    );
  });
});

describe("formatViolation", () => {
  it("prefixes the message with file, line and column", () => {
    expect(
      formatViolation({
        column: 7,
        file: "src/core/a.ts",
        line: 3,
        message: "Mensagem.",
      }),
    ).toBe("src/core/a.ts:3:7 Mensagem.");
  });

  it("uses only the file when there is no position", () => {
    expect(formatViolation({ file: "a.ts", message: "Mensagem." })).toBe(
      "a.ts Mensagem.",
    );
  });
});

describe("rootPath", () => {
  it("shows a file relative to the root, separated by /", () => {
    expect(rootPath("tools", join("tools", "checks", "a.ts"))).toBe(
      "checks/a.ts",
    );
    expect(rootPath(".", resolve("src", "core", "a.ts"))).toBe("src/core/a.ts");
  });
});
