import { explain, pipelineCeiling } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { listTree } from "#tools/checks/tree.ts";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const ceiling = 150;

export async function ceilingViolations(root: string): Promise<Violation[]> {
  const files = (await listTree(root)).filter(
    (entry) => !entry.directory && isPipelineFile(entry.path),
  );
  const counted = await Promise.all(
    files.map(async ({ path }) => ({
      lines: lineCount(await readFile(join(root, path), "utf8")),
      path,
    })),
  );
  return counted
    .filter(({ lines }) => lines > ceiling)
    .map(({ lines, path }) => ({
      file: path,
      message: explain(
        pipelineCeiling,
        `Arquivo da pipeline com ${String(lines)} linhas; o teto é ${String(ceiling)}.`,
      ),
    }));
}

export function isPipelineFile(path: string): boolean {
  return (
    path === "CLAUDE.md" ||
    path.startsWith("pipeline/") ||
    /^\.claude\/agents\/[^/]+$/u.test(path)
  );
}

export function lineCount(text: string): number {
  if (text === "") {
    return 0;
  }
  const lines = text.split(/\r?\n/u);
  return lines.at(-1) === "" ? lines.length - 1 : lines.length;
}

if (import.meta.main) {
  report(await ceilingViolations("."));
}
