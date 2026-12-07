import { formatViolation } from "#tools/checks/report.ts";
import { scratchTrees } from "#tools/checks/scratch-tree.ts";
import { secretFindings, secretViolations } from "#tools/checks/secrets.ts";
import { describe, expect, it } from "vitest";

const scratchTree = scratchTrees();

const token = ["ghp", "_", "a1B2".repeat(9)].join("");

describe("secretViolations", () => {
  it("accepts files without secrets", async () => {
    const root = await scratchTree({ "src/core/index.ts": "export {};\n" });
    expect(await secretViolations(root)).toEqual([]);
  });

  it("refuses a secret in a file the git does not ignore, masked", async () => {
    const root = await scratchTree({
      ".gitignore": "ignored/\n",
      "ignored/a.ts": `export const a = "${token}";\n`,
      "src/core/index.ts": `export {};\nexport const a = "${token}";\n`,
    });
    const messages = (await secretViolations(root)).map(formatViolation);
    expect(messages).toEqual([
      expect.stringMatching(
        /^src\/core\/index\.ts:2:19 Segredo: Segredo encontrado pelo secretlint \(@secretlint\/secretlint-rule-github, GITHUB_TOKEN\)\. Como corrigir: tire o segredo do arquivo/u,
      ),
    ]);
    expect(messages.join("\n")).not.toContain(token);
  });
});

describe("secretFindings", () => {
  it("refuses output outside the expected shape", () => {
    expect(() => secretFindings("{}", ".")).toThrow(/fora do esperado/u);
    expect(() =>
      secretFindings(JSON.stringify([{ filePath: "a.ts" }]), "."),
    ).toThrow(/falta messages/u);
  });
});
