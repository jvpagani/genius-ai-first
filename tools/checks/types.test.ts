import { typeViolations } from "#tools/checks/types.ts";
import ts from "typescript";
import { describe, expect, it } from "vitest";

function programOf(source: string, root = "sample.ts"): ts.Program {
  const options: ts.CompilerOptions = {
    lib: ["lib.esnext.d.ts"],
    noEmit: true,
    strict: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  return ts.createProgram({
    host: {
      ...host,
      fileExists: (file) => file === root || host.fileExists(file),
      getSourceFile: (file, version) =>
        file === root
          ? ts.createSourceFile(file, source, version)
          : host.getSourceFile(file, version),
    },
    options,
    rootNames: [root],
  });
}

describe("typeViolations", () => {
  it("accepts typed code", () => {
    expect(typeViolations(programOf("export const a: number = 1;"))).toEqual(
      [],
    );
  });

  it("reports a type error as CODE-4 with its position", () => {
    const [violation, ...rest] = typeViolations(
      programOf('export const a: number = "b";'),
    );
    expect(rest).toEqual([]);
    expect(violation).toMatchObject({ column: 14, file: "sample.ts", line: 1 });
    expect(violation?.message).toMatch(
      /^CODE-4: .*\(TS2322\) Como corrigir: /u,
    );
  });

  it("reports an implicit any as CODE-4", () => {
    const [violation] = typeViolations(
      programOf("export function f(a) { return a; }"),
    );
    expect(violation?.message).toMatch(/^CODE-4: .*\(TS7006\)/u);
  });
});

describe("typeViolations paths", () => {
  it("shows the file relative to the root, separated by /", () => {
    const [violation] = typeViolations(
      programOf('export const a: number = "b";', "src/core/sample.ts"),
    );
    expect(violation?.file).toBe("src/core/sample.ts");
  });
});
