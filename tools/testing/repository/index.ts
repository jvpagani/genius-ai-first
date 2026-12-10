import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const roots: string[] = [];

export const createTemporaryRepository = (files: Readonly<Record<string, string>>): string => {
  const root = mkdtempSync(join(tmpdir(), 'genius-teste-'));
  roots.push(root);
  execFileSync('git', ['init', '--quiet'], { cwd: root });

  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }

  return root;
};

export const removeTemporaryRepositories = (): void => {
  for (const root of roots.splice(0)) {
    rmSync(root, { force: true, recursive: true });
  }
};

export const clientSource = (domain: string): string =>
  `import type { ClientMetadata } from '@/tools/metadata/client-schema';\nconst client: ClientMetadata = { domains: ['${domain}'], name: 'Cliente', products: ['sd'] };\nexport default client;\n`;

export const pluginSource = `const plugin = { author: 'Equipe Genius', createdAt: '2026-12-09', description: 'Oculta o CPF.', pages: ['/'], product: 'sd', status: 'active', ticket: 'GEN-1' };\nexport default plugin;\n`;
