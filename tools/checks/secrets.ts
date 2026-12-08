import { explain, secrets } from "#tools/checks/pipeline-rules.ts";
import { report, rootPath, type Violation } from "#tools/checks/report.ts";
import { resolve } from "node:path";
import { runSecretLint } from "secretlint";

export const secretlintConfig = ".secretlintrc.json";

export function secretFindings(output: string, root: string): Violation[] {
  const results: unknown = JSON.parse(output);
  if (!Array.isArray(results)) {
    throw unexpected("a lista de resultados");
  }
  return results.flatMap((result: unknown) => {
    const file = rootPath(root, text(result, "filePath"));
    const messages = property(result, "messages");
    if (!Array.isArray(messages)) {
      throw unexpected("messages");
    }
    return messages.map((message: unknown): Violation => {
      const start = property(property(message, "loc"), "start");
      const found = `${text(message, "ruleId")}, ${text(message, "messageId")}`;
      return {
        column: count(start, "column") + 1,
        file,
        line: count(start, "line"),
        message: explain(
          secrets,
          `Segredo encontrado pelo secretlint (${found}).`,
        ),
      };
    });
  });
}

export async function secretViolations(
  root: string,
  config: string = secretlintConfig,
): Promise<Violation[]> {
  const result = await runSecretLint({
    cliOptions: { cwd: resolve(root), filePathOrGlobList: ["**/*"] },
    engineOptions: {
      color: false,
      configFilePath: resolve(config),
      formatter: "json",
      maskSecrets: true,
    },
  });
  if (result.stderr !== null) {
    throw result.stderr;
  }
  return secretFindings(result.stdout ?? "[]", root);
}

function count(value: unknown, key: string): number {
  const found = property(value, key);
  if (typeof found !== "number") {
    throw unexpected(key);
  }
  return found;
}

function property(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }
  return new Map<string, unknown>(Object.entries(value)).get(key);
}

function text(value: unknown, key: string): string {
  const found = property(value, key);
  if (typeof found !== "string") {
    throw unexpected(key);
  }
  return found;
}

function unexpected(what: string): Error {
  return new Error(`Saída do secretlint fora do esperado: falta ${what}.`);
}

if (import.meta.main) {
  report(await secretViolations("."));
}
