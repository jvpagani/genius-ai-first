export type IgnoreMatcher = (path: string, directory: boolean) => boolean;

interface Pattern {
  readonly anchored: boolean;
  readonly directoryOnly: boolean;
  readonly expression: RegExp;
  readonly negated: boolean;
}

export function gitignore(text: string): IgnoreMatcher {
  const patterns = text.split(/\r?\n/u).flatMap(parse);
  return (path, directory) => {
    const name = path.slice(path.lastIndexOf("/") + 1);
    let ignored = false;
    for (const pattern of patterns) {
      if (pattern.directoryOnly && !directory) {
        continue;
      }
      if (pattern.expression.test(pattern.anchored ? path : name)) {
        ignored = !pattern.negated;
      }
    }
    return ignored;
  };
}

function classOf(glob: string, start: number): [string, number] | undefined {
  const end = glob.indexOf("]", start + 2);
  if (end === -1) {
    return undefined;
  }
  const body = glob.slice(start + 1, end);
  const negated = body.startsWith("!") || body.startsWith("^");
  const members = (negated ? body.slice(1) : body).replaceAll(
    /[\\[\]{}()|/]/gu,
    String.raw`\$&`,
  );
  return [`[${negated ? "^/" : ""}${members}]`, end];
}

function parse(line: string): Pattern[] {
  const text = line.replace(/(?<!\\)\s+$/u, "");
  if (text === "" || text.startsWith("#")) {
    return [];
  }
  const negated = text.startsWith("!");
  const unnegated = negated ? text.slice(1) : text;
  const directoryOnly = unnegated.endsWith("/");
  const body = directoryOnly ? unnegated.slice(0, -1) : unnegated;
  const anchored = body.includes("/");
  const glob = body.startsWith("/") ? body.slice(1) : body;
  return [{ anchored, directoryOnly, expression: toExpression(glob), negated }];
}

function toExpression(glob: string): RegExp {
  let source = "";
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob.charAt(index);
    if (glob.startsWith("**/", index)) {
      source += "(?:.*/)?";
      index += 2;
    } else if (glob.startsWith("**", index)) {
      source += ".*";
      index += 1;
    } else if (char === "*") {
      source += "[^/]*";
    } else if (char === "?") {
      source += "[^/]";
    } else if (char === "[") {
      const range = classOf(glob, index);
      source += range?.[0] ?? String.raw`\[`;
      index = range?.[1] ?? index;
    } else if (char === "\\" && index + 1 < glob.length) {
      index += 1;
      source += RegExp.escape(glob.charAt(index));
    } else {
      source += RegExp.escape(char);
    }
  }
  return new RegExp(`^${source}$`, "u");
}
