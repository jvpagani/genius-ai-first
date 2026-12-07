import { toolNames, toolRootEntries } from "#tools/checks/names-config.ts";
import { code5, explain } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { listTree, type TreeEntry } from "#tools/checks/tree.ts";
import { kebabCase } from "#tools/meta/contract.ts";
import { clientsFolder } from "#tools/meta/read.ts";

const scriptNameParts = 3;

export function nameViolations(entries: readonly TreeEntry[]): Violation[] {
  return entries.flatMap((entry) =>
    problemsOf(entry).map((message) => ({
      file: entry.path,
      message: explain(code5, message),
    })),
  );
}

function isScriptFolder(entry: TreeEntry): boolean {
  const [top, , script, ...rest] = entry.path.split("/");
  return (
    entry.directory &&
    top === clientsFolder &&
    script !== undefined &&
    rest.length === 0
  );
}

function problemsOf(entry: TreeEntry): string[] {
  const name = entry.path.slice(entry.path.lastIndexOf("/") + 1);
  if (toolNames.includes(name) || toolRootEntries.includes(entry.path)) {
    return [];
  }
  const parts = entry.directory ? [name] : name.split(".");
  if (!parts.every((part) => kebabCase.test(part))) {
    return [
      `"${name}" fora do padrão: ASCII, minúsculas e kebab-case${entry.directory ? "" : " em cada parte separada por ponto"}.`,
    ];
  }
  if (isScriptFolder(entry) && name.split("-").length < scriptNameParts) {
    return [
      `Pasta de script "${name}" fora de ação-elemento-local: precisa de ${String(scriptNameParts)} partes ou mais.`,
    ];
  }
  return [];
}

if (import.meta.main) {
  report(nameViolations(await listTree(".")));
}
