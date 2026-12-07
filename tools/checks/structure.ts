import { explain, struct1 } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import {
  fileTypes,
  rootEntries,
  sourceAreas,
} from "#tools/checks/structure-config.ts";
import { listTree, type TreeEntry } from "#tools/checks/tree.ts";
import {
  clientMetadataFile,
  clientsFolder,
  entryFiles,
  scriptMetadataFile,
} from "#tools/meta/read.ts";

interface Tree {
  readonly files: ReadonlySet<string>;
  readonly folders: ReadonlySet<string>;
}

export function structureViolations(
  entries: readonly TreeEntry[],
): Violation[] {
  const tree: Tree = {
    files: new Set(entries.filter((e) => !e.directory).map((e) => e.path)),
    folders: new Set(entries.filter((e) => e.directory).map((e) => e.path)),
  };
  return entries.flatMap((entry) =>
    problemsOf(entry, tree).map((message) => ({
      file: entry.path,
      message: explain(struct1, message),
    })),
  );
}

function clientProblems(entry: TreeEntry, depth: number, tree: Tree): string[] {
  if (depth === 1) {
    if (!entry.directory) {
      return [`Em ${clientsFolder}/ só ficam pastas de cliente.`];
    }
    return tree.files.has(`${entry.path}/${clientMetadataFile}`)
      ? []
      : [`Pasta de cliente sem \`${clientMetadataFile}\`.`];
  }
  if (depth === 2) {
    if (!entry.directory) {
      return entry.path.endsWith(`/${clientMetadataFile}`)
        ? []
        : [
            `Na pasta do cliente só ficam \`${clientMetadataFile}\` e pastas de script.`,
          ];
    }
    return scriptProblems(entry, tree);
  }
  return typeProblems(entry, fileTypes.clients, clientsFolder);
}

function fixtureProblems(
  entry: TreeEntry,
  [client = "", ...rest]: readonly string[],
  tree: Tree,
): string[] {
  if (rest.length === 0) {
    if (!entry.directory) {
      return ["Em fixtures/ só ficam pastas de cliente."];
    }
    return tree.folders.has(`${clientsFolder}/${client}`)
      ? []
      : [`"${client}" não é cliente existente em ${clientsFolder}/.`];
  }
  if (rest.length === 1 && !entry.directory) {
    return ["Em fixtures/<cliente>/ só ficam pastas de página."];
  }
  return [];
}

function problemsOf(entry: TreeEntry, tree: Tree): string[] {
  const [top = "", ...rest] = entry.path.split("/");
  if (rest.length === 0) {
    return rootEntries.includes(top)
      ? []
      : [`"${top}" não está na lista fechada de entradas da raiz.`];
  }
  switch (top) {
    case clientsFolder:
      return clientProblems(entry, rest.length, tree);
    case "docs":
      return typeProblems(entry, fileTypes.docs, top);
    case "fixtures":
      return fixtureProblems(entry, rest, tree);
    case "src":
      return sourceProblems(entry, rest);
    default:
      return [];
  }
}

function scriptProblems(entry: TreeEntry, tree: Tree): string[] {
  const entries = entryFiles.filter((file) =>
    tree.files.has(`${entry.path}/${file}`),
  );
  return [
    ...(tree.files.has(`${entry.path}/${scriptMetadataFile}`)
      ? []
      : [`Pasta de script sem \`${scriptMetadataFile}\`.`]),
    ...(entries.length === 0
      ? [`Pasta de script sem \`${entryFiles.join("` ou `")}\`.`]
      : []),
    ...(entries.length > 1
      ? [
          `Pasta de script com \`${entries.join("` e `")}\`; fica só um ponto de entrada.`,
        ]
      : []),
  ];
}

function sourceProblems(
  entry: TreeEntry,
  [area = "", ...rest]: readonly string[],
): string[] {
  if (!sourceAreas.includes(area)) {
    return rest.length === 0
      ? [`Em src/ só existem as áreas ${sourceAreas.join(", ")}.`]
      : [];
  }
  if (rest.length === 0) {
    return entry.directory
      ? []
      : [`"src/${area}" precisa ser a pasta da área.`];
  }
  return typeProblems(entry, fileTypes.src, "src");
}

function typeProblems(
  entry: TreeEntry,
  types: readonly string[],
  area: string,
): string[] {
  if (entry.directory) {
    return [];
  }
  const name = entry.path.slice(entry.path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  const type = dot > 0 ? name.slice(dot) : "";
  return types.includes(type)
    ? []
    : [`Tipo de arquivo fora da lista de ${area}/ (${types.join(", ")}).`];
}

if (import.meta.main) {
  report(structureViolations(await listTree(".")));
}
