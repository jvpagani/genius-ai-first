import { relative, resolve, sep } from "node:path";

export interface Violation {
  readonly column?: number;
  readonly file: string;
  readonly line?: number;
  readonly message: string;
}

export function formatViolation(violation: Violation): string {
  const position = [violation.file, violation.line, violation.column]
    .filter((part) => part !== undefined)
    .join(":");
  return `${position} ${violation.message}`;
}

export function report(violations: readonly Violation[]): void {
  for (const violation of violations) {
    console.error(formatViolation(violation));
  }
  if (violations.length > 0) {
    process.exitCode = 1;
  }
}

export function rootPath(root: string, file: string): string {
  return relative(resolve(root), resolve(file)).split(sep).join("/");
}
