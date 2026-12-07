import { sourceAreas } from "#tools/checks/structure-config.ts";
import {
  clientMetadataFile,
  clientsFolder,
  scriptMetadataFile,
} from "#tools/meta/read.ts";
import { relative, resolve, sep } from "node:path";

export type Place =
  | { readonly area: string; readonly kind: "area" }
  | { readonly client: string; readonly kind: "client" }
  | {
      readonly client: string;
      readonly kind: "script";
      readonly metadata: boolean;
      readonly script: string;
    }
  | { readonly kind: "tooling" };

export type Target =
  | { readonly area: string; readonly interior: boolean; readonly kind: "area" }
  | { readonly kind: "clients"; readonly path: string }
  | { readonly kind: "tools" };

export function describePlace(place: Place): string {
  switch (place.kind) {
    case "area":
      return `src/${place.area}`;
    case "client":
      return `${clientsFolder}/${place.client}/${clientMetadataFile}`;
    case "script":
      return `${clientsFolder}/${place.client}/${place.script}`;
    case "tooling":
      return "tools ou raiz";
  }
}

export function placeOf(cwd: string, filename: string): Place {
  const path = relative(cwd, resolve(cwd, filename)).split(sep).join("/");
  const [top, first, second, ...rest] = path.split("/");
  if (top === "src" && first !== undefined) {
    return { area: second === undefined ? "" : first, kind: "area" };
  }
  if (top !== clientsFolder || first === undefined || second === undefined) {
    return { kind: "tooling" };
  }
  if (rest.length === 0) {
    return { client: first, kind: "client" };
  }
  return {
    client: first,
    kind: "script",
    metadata: rest.length === 1 && rest[0] === scriptMetadataFile,
    script: second,
  };
}

export function targetOf(text: string, complete: boolean): Target | undefined {
  if (!text.startsWith("#")) {
    return undefined;
  }
  const [alias = "", ...rest] = text.slice(1).split("/");
  if (sourceAreas.includes(alias)) {
    return {
      area: alias,
      interior: rest.length > 0 || !complete,
      kind: "area",
    };
  }
  if (alias === clientsFolder) {
    return { kind: "clients", path: rest.join("/") };
  }
  if (alias === "tools") {
    return { kind: "tools" };
  }
  return undefined;
}
