import { code4, explain } from "#tools/checks/pipeline-rules.ts";
import { report, rootPath, type Violation } from "#tools/checks/report.ts";
import ts from "typescript";

export function programFromConfig(configPath: string): ts.Program {
  const unrecoverable: ts.Diagnostic[] = [];
  const config = ts.getParsedCommandLineOfConfigFile(configPath, undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      unrecoverable.push(diagnostic);
    },
  });
  if (config === undefined) {
    const messages = unrecoverable.map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
    );
    throw new Error(
      `Não foi possível ler ${configPath}: ${messages.join(" ")}`,
    );
  }
  return ts.createProgram({
    configFileParsingDiagnostics: config.errors,
    options: config.options,
    projectReferences: config.projectReferences,
    rootNames: config.fileNames,
  });
}

export function typeViolations(program: ts.Program): Violation[] {
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const text = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
    const message = explain(code4, `${text} (TS${String(diagnostic.code)})`);
    if (diagnostic.file === undefined || diagnostic.start === undefined) {
      return { file: "tsconfig.json", message };
    }
    const { character, line } = diagnostic.file.getLineAndCharacterOfPosition(
      diagnostic.start,
    );
    return {
      column: character + 1,
      file: rootPath(process.cwd(), diagnostic.file.fileName),
      line: line + 1,
      message,
    };
  });
}

if (import.meta.main) {
  report(typeViolations(programFromConfig("tsconfig.json")));
}
