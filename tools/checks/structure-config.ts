export const rootEntries: readonly string[] = [
  ".claude",
  ".gitattributes",
  ".gitignore",
  ".node-version",
  ".prettierignore",
  ".secretlintrc.json",
  "CLAUDE.md",
  "README.md",
  "clients",
  "docs",
  "eslint.config.js",
  "fixtures",
  "lefthook.yml",
  "package.json",
  "pipeline",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "prettier.config.ts",
  "src",
  "tools",
  "tsconfig.json",
  "vitest.config.ts",
];

export const sourceAreas: readonly string[] = [
  "core",
  "features",
  "platform",
  "ui",
];

export const fileTypes = {
  clients: [".css", ".ts", ".tsx"],
  docs: [".md"],
  src: [".css", ".ts", ".tsx"],
} as const satisfies Readonly<Record<string, readonly string[]>>;
