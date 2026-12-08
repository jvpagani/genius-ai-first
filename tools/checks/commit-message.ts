import { commitMessage, explain } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { kebabCase } from "#tools/meta/contract.ts";
import { clientsFolder, listClients } from "#tools/meta/read.ts";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

export const commitTypes: readonly string[] = [
  "chore",
  "docs",
  "feat",
  "fix",
  "refactor",
  "test",
];

const header = /^(?<type>\w+)(?:\((?<scope>[^()]*)\))?: (?<description>\S.*)$/u;

const scissors = /^# -+ >8 -+$/u;

export function commitMessageProblems(
  message: string,
  files: readonly string[],
  clients: readonly string[],
): string[] {
  const subject = subjectOf(message);
  if (subject === undefined) {
    return ["Mensagem de commit vazia."];
  }
  const groups = header.exec(subject)?.groups;
  if (groups === undefined) {
    return [
      `Cabeçalho "${subject}" fora do formato \`tipo(escopo): descrição\` ou \`tipo: descrição\`.`,
    ];
  }
  const { scope, type = "" } = groups;
  return [
    ...(commitTypes.includes(type)
      ? []
      : [`Tipo "${type}" fora da lista: ${commitTypes.join(", ")}.`]),
    ...scopeProblems(scope, touchedClients(files), clients),
  ];
}

export function commitMessageViolations(
  file: string,
  message: string,
  files: readonly string[],
  clients: readonly string[],
): Violation[] {
  return commitMessageProblems(message, files, clients).map((problem) => ({
    file,
    message: explain(commitMessage, problem),
  }));
}

export function splitNames(output: string): string[] {
  return output.split("\0").filter((file) => file !== "");
}

export function stagedFiles(): string[] {
  return splitNames(
    execFileSync(
      "git",
      ["diff", "--cached", "--name-only", "--no-renames", "-z"],
      { encoding: "utf8" },
    ),
  );
}

export function touchedClients(files: readonly string[]): string[] {
  const slugs = files.flatMap((file) => {
    const [top, slug, ...rest] = file.split("/");
    return top === clientsFolder && slug !== undefined && rest.length > 0
      ? [slug]
      : [];
  });
  return [...new Set(slugs)].sort();
}

function clientScopeProblems(
  parts: readonly string[],
  touched: readonly string[],
  clients: readonly string[],
): string[] {
  const listed = parts.flatMap((part, index) => {
    if (!kebabCase.test(part)) {
      return [`"${part}" no escopo fora de kebab-case.`];
    }
    if (parts.indexOf(part) !== index) {
      return [`"${part}" repetido no escopo.`];
    }
    if (touched.includes(part)) {
      return [];
    }
    return clients.includes(part)
      ? [`"${part}" no escopo, mas o commit não toca ${clientsFolder}/${part}.`]
      : [`"${part}" no escopo não é cliente existente em ${clientsFolder}/.`];
  });
  const missing = touched
    .filter((slug) => !parts.includes(slug))
    .map(
      (slug) => `O commit toca ${clientsFolder}/${slug}, que falta no escopo.`,
    );
  return [...listed, ...missing];
}

function scopeProblems(
  scope: string | undefined,
  touched: readonly string[],
  clients: readonly string[],
): string[] {
  if (touched.length > 0) {
    return scope === undefined
      ? [
          `O commit toca ${touched.map((slug) => `${clientsFolder}/${slug}`).join(", ")}: o escopo é obrigatório e lista esses clientes.`,
        ]
      : clientScopeProblems(scope.split(","), touched, clients);
  }
  if (scope === undefined) {
    return [];
  }
  return scope.includes(",")
    ? untouchedListProblems(scope.split(","), clients)
    : kebabCase.test(scope)
      ? []
      : [`Escopo "${scope}" fora de kebab-case.`];
}

function subjectOf(message: string): string | undefined {
  const lines = message.split(/\r?\n/u);
  const end = lines.findIndex((line) => scissors.test(line));
  return lines
    .slice(0, end === -1 ? lines.length : end)
    .find((line) => !line.startsWith("#") && line.trim() !== "")
    ?.trimEnd();
}

function untouchedListProblems(
  parts: readonly string[],
  clients: readonly string[],
): string[] {
  return parts.flatMap((part, index) => {
    if (!kebabCase.test(part)) {
      return [`"${part}" no escopo fora de kebab-case.`];
    }
    if (parts.indexOf(part) !== index) {
      return [`"${part}" repetido no escopo.`];
    }
    return clients.includes(part)
      ? []
      : [`"${part}" no escopo não é cliente existente em ${clientsFolder}/.`];
  });
}

if (import.meta.main) {
  const file = process.argv[2];
  if (file === undefined) {
    throw new Error(
      "Passe o arquivo da mensagem: node tools/checks/commit-message.ts <arquivo>.",
    );
  }
  const clients = await listClients(".");
  report(
    commitMessageViolations(
      file,
      await readFile(file, "utf8"),
      stagedFiles(),
      clients.map(({ slug }) => slug),
    ),
  );
}
