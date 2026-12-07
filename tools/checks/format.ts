import { code1 } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { listTree } from "#tools/checks/tree.ts";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { check, getFileInfo, resolveConfig } from "prettier";

const ignoreFiles = [".gitignore", ".prettierignore"];

export const unformattedMessage = `Fora do formato do Prettier, que também fixa a ordem das classes do Tailwind (${code1.id}). Como corrigir: rode \`pnpm fix\`.`;

export const unreadableMessage =
  "O Prettier não conseguiu ler o arquivo. Como corrigir: corrija a sintaxe apontada abaixo.";

export async function formatProblem(
  file: string,
  text: string,
): Promise<string | undefined> {
  try {
    const options = await resolveConfig(file);
    const formatted = await check(text, { ...options, filepath: file });
    return formatted ? undefined : unformattedMessage;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `${unreadableMessage}\n${reason}`;
  }
}

export async function formatViolations(root: string): Promise<Violation[]> {
  const ignorePath = ignoreFiles.map((file) => join(root, file));
  const violations: Violation[] = [];
  for (const entry of await listTree(root)) {
    if (entry.directory) {
      continue;
    }
    const file = join(root, entry.path);
    const info = await getFileInfo(file, { ignorePath, resolveConfig: true });
    if (info.ignored || info.inferredParser === null) {
      continue;
    }
    const message = await formatProblem(file, await readFile(file, "utf8"));
    if (message !== undefined) {
      violations.push({ file: entry.path, message });
    }
  }
  return violations;
}

if (import.meta.main) {
  report(await formatViolations("."));
}
