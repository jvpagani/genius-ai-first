export interface Issue {
  message: string;
  path: string;
}

export const formatIssues = (issues: readonly Issue[]): string =>
  issues.map(({ message, path }) => `✖ ${path}: ${message}`).join('\n');
