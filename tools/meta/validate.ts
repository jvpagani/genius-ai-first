import {
  brandColor,
  type ClientMeta,
  githubUser,
  isoDate,
  kebabCase,
  type ScriptMeta,
  scriptStatuses,
  ticket,
} from "#tools/meta/contract.ts";
import { platforms } from "#tools/meta/platforms.ts";
import { products } from "#tools/meta/products.ts";

export interface Lists {
  readonly platforms: Readonly<Record<string, string>>;
  readonly products: Readonly<Record<string, string>>;
}

type Check = (value: unknown, lists: Lists) => readonly string[];

type Checks<Meta> = { readonly [Key in keyof Meta]-?: Check };

type Fields = Readonly<Record<string, unknown>>;

export const lists: Lists = { platforms, products };

export const listFiles: Readonly<Record<keyof Lists, string>> = {
  platforms: "tools/meta/platforms.ts",
  products: "tools/meta/products.ts",
};

const clientChecks: Checks<ClientMeta> = {
  brandColors: brandColorProblems,
  channels: channelProblems,
  name: textProblems,
  platforms: (value, current) =>
    listProblems(value, (item) => listedProblems(item, current, "platforms")),
};

const scriptChecks: Checks<ScriptMeta> = {
  author: (value) =>
    matches(value, githubUser)
      ? []
      : [
          `precisa ser um usuário do GitHub (letras, números e hífens simples, sem hífen nas pontas, até 39 caracteres); veio ${shown(value)}.`,
        ],
  date: (value) =>
    isValidDate(value)
      ? []
      : [
          `precisa ser uma data válida no formato AAAA-MM-DD; veio ${shown(value)}.`,
        ],
  description: textProblems,
  platform: (value, current) => listedProblems(value, current, "platforms"),
  product: (value, current) => listedProblems(value, current, "products"),
  status: (value) =>
    scriptStatuses.some((status) => status === value)
      ? []
      : [
          `precisa ser um de ${scriptStatuses.join(", ")}; veio ${shown(value)}.`,
        ],
  targetPages: (value) => listProblems(value, textProblems),
  ticket: (value) =>
    matches(value, ticket)
      ? []
      : [`precisa casar ${ticket.source}, como GEN-123; veio ${shown(value)}.`],
};

export function clientProblems(
  value: unknown,
  current: Lists = lists,
): string[] {
  return metaProblems(value, clientChecks, current);
}

export function isClientMeta(
  value: unknown,
  current: Lists = lists,
): value is ClientMeta {
  return clientProblems(value, current).length === 0;
}

export function listEntryProblems(
  list: keyof Lists,
  current: Lists = lists,
): string[] {
  return Object.entries(current[list]).flatMap(([key, label]) => [
    ...(kebabCase.test(key) ? [] : [`"${key}" precisa ser kebab-case.`]),
    ...(label.trim() === "" ? [`"${key}" precisa de um nome não vazio.`] : []),
  ]);
}

export function scriptProblems(
  value: unknown,
  current: Lists = lists,
  client?: ClientMeta,
): string[] {
  const problems = metaProblems(value, scriptChecks, current);
  const platform = fieldsOf(value)?.["platform"];
  if (
    client !== undefined &&
    typeof platform === "string" &&
    Object.hasOwn(current.platforms, platform) &&
    !client.platforms.some((item) => item === platform)
  ) {
    problems.push(
      `"platform" "${platform}" não está nas plataformas do client.ts do cliente.`,
    );
  }
  return problems;
}

function brandColorProblems(value: unknown): string[] {
  const colors = fieldsOf(value);
  if (colors === undefined || Object.keys(colors).length === 0) {
    return ["precisa ser um objeto com ao menos uma cor."];
  }
  return Object.entries(colors).flatMap(([name, color]) => [
    ...(kebabCase.test(name)
      ? []
      : [`tem o nome "${name}", que precisa ser kebab-case.`]),
    ...(matches(color, brandColor)
      ? []
      : [
          `tem a cor "${name}" fora do formato #rrggbb em minúsculas; veio ${shown(color)}.`,
        ]),
  ]);
}

function channelProblems(value: unknown): readonly string[] {
  return listProblems(value, (item) =>
    isHttpsOrigin(item)
      ? []
      : [
          `precisa ser uma origem https, como https://www.exemplo.com.br; veio ${shown(item)}.`,
        ],
  );
}

function fieldsOf(value: unknown): Fields | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  return value as Fields;
}

function isHttpsOrigin(value: unknown): boolean {
  if (typeof value !== "string" || !URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  return url.protocol === "https:" && url.origin === value;
}

function isValidDate(value: unknown): boolean {
  if (typeof value !== "string" || !isoDate.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function listedProblems(
  value: unknown,
  current: Lists,
  list: keyof Lists,
): string[] {
  if (typeof value === "string" && Object.hasOwn(current[list], value)) {
    return [];
  }
  return [
    `tem ${shown(value)}, que não está na lista única em ${listFiles[list]}.`,
  ];
}

function listProblems(
  value: unknown,
  itemProblems: (item: unknown) => readonly string[],
): readonly string[] {
  if (!Array.isArray(value) || value.length === 0) {
    return ["precisa ser uma lista não vazia."];
  }
  const items: readonly unknown[] = value;
  const repeated = items.filter((item, index) => items.indexOf(item) !== index);
  return [
    ...items.flatMap(itemProblems),
    ...repeated.map((item) => `repete ${shown(item)}.`),
  ];
}

function matches(value: unknown, pattern: RegExp): boolean {
  return typeof value === "string" && pattern.test(value);
}

function metaProblems(
  value: unknown,
  checks: Readonly<Record<string, Check>>,
  current: Lists,
): string[] {
  const fields = fieldsOf(value);
  if (fields === undefined) {
    return ["o `export default` precisa ser um objeto com os metadados."];
  }
  const unknown = Object.keys(fields)
    .filter((key) => !Object.hasOwn(checks, key))
    .map((key) => `campo desconhecido "${key}".`);
  const known = Object.entries(checks).flatMap(([key, check]) =>
    Object.hasOwn(fields, key)
      ? check(fields[key], current).map((problem) => `"${key}" ${problem}`)
      : [`falta o campo "${key}".`],
  );
  return [...unknown, ...known];
}

function shown(value: unknown): string {
  const text: string | undefined = JSON.stringify(value);
  return text ?? String(value);
}

function textProblems(value: unknown): string[] {
  return typeof value === "string" && value.trim() !== ""
    ? []
    : [`precisa ser um texto não vazio; veio ${shown(value)}.`];
}
