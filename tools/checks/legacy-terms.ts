import { legacyTerms } from "#tools/checks/legacy-terms-config.ts";
import { explain, plat2 } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { listTree } from "#tools/checks/tree.ts";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

interface Occurrence {
  readonly column: number;
  readonly term: string;
}

export const legacyTermsFile = "tools/checks/legacy-terms-config.ts";

export async function legacyTermViolations(
  root: string,
  terms: readonly string[] = legacyTerms,
): Promise<Violation[]> {
  const entries = (await listTree(root)).filter(
    (entry) => entry.path !== legacyTermsFile,
  );
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const name = entry.path.slice(entry.path.lastIndexOf("/") + 1);
      const inName = occurrences(name, terms).map(({ term }) => ({
        file: entry.path,
        message: explain(plat2, `Termo do legado "${term}" no nome.`),
      }));
      if (entry.directory) {
        return inName;
      }
      const text = await readFile(join(root, entry.path), "utf8");
      return [...inName, ...termViolations(entry.path, text, terms)];
    }),
  );
  return nested.flat();
}

export function termViolations(
  file: string,
  text: string,
  terms: readonly string[],
): Violation[] {
  return text.split(/\r?\n/u).flatMap((line, index) =>
    occurrences(line, terms).map(({ column, term }) => ({
      column,
      file,
      line: index + 1,
      message: explain(plat2, `Termo do legado "${term}".`),
    })),
  );
}

function occurrences(text: string, terms: readonly string[]): Occurrence[] {
  return terms
    .filter((term) => term !== "")
    .flatMap((term) =>
      [...text.matchAll(new RegExp(RegExp.escape(term), "giu"))].map(
        (match) => ({ column: match.index + 1, term }),
      ),
    );
}

if (import.meta.main) {
  report(await legacyTermViolations("."));
}
