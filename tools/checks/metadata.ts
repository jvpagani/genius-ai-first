import { explain, struct4 } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import {
  clientMetadataPath,
  clientsFolder,
  listClients,
  loadMetadata,
  type Metadata,
  scriptMetadataPath,
} from "#tools/meta/read.ts";
import { similarSlugs } from "#tools/meta/slugs.ts";
import {
  clientProblems,
  isClientMeta,
  listEntryProblems,
  listFiles,
  type Lists,
  lists,
  scriptProblems,
} from "#tools/meta/validate.ts";

export async function metadataViolations(
  root: string,
  current: Lists = lists,
): Promise<Violation[]> {
  const violations = [
    ...violationsAt(
      listFiles.platforms,
      listEntryProblems("platforms", current).map(invalidList),
    ),
    ...violationsAt(
      listFiles.products,
      listEntryProblems("products", current).map(invalidList),
    ),
  ];
  const clients = await listClients(root);
  for (const client of clients) {
    const clientFile = clientMetadataPath(client.slug);
    const clientMeta = await loadMetadata(root, clientFile);
    violations.push(
      ...violationsAt(
        clientFile,
        problemsOf(clientMeta, (value) => clientProblems(value, current)),
      ),
    );
    const owner =
      clientMeta.state === "loaded" && isClientMeta(clientMeta.value, current)
        ? clientMeta.value
        : undefined;
    for (const script of client.scripts) {
      const scriptFile = scriptMetadataPath(client.slug, script);
      const scriptMeta = await loadMetadata(root, scriptFile);
      violations.push(
        ...violationsAt(
          scriptFile,
          problemsOf(scriptMeta, (value) =>
            scriptProblems(value, current, owner),
          ),
        ),
      );
    }
  }
  for (const [slug, other] of similarSlugs(clients.map(({ slug }) => slug))) {
    violations.push(
      ...violationsAt(`${clientsFolder}/${other}`, [
        `Slug de cliente "${other}" parecido com "${slug}".`,
      ]),
    );
  }
  return violations;
}

function invalidList(problem: string): string {
  return `Lista única inválida: ${problem}`;
}

function problemsOf(
  metadata: Metadata,
  validate: (value: unknown) => readonly string[],
): string[] {
  switch (metadata.state) {
    case "broken":
      return [`Metadado ilegível: ${metadata.error}`];
    case "loaded":
      return validate(metadata.value).map(
        (problem) => `Metadado inválido: ${problem}`,
      );
    case "missing":
      return [];
  }
}

function violationsAt(file: string, messages: readonly string[]): Violation[] {
  return messages.map((message) => ({
    file,
    message: explain(struct4, message),
  }));
}

if (import.meta.main) {
  report(await metadataViolations("."));
}
