import { createJiti } from 'jiti';
import { join } from 'node:path';

import type { Issue } from '@/tools/issue';
import type { MetadataRecord } from '@/tools/metadata';

import { isMetadataFile } from '@/tools/metadata/locations';

export interface LoadResult {
  issues: Issue[];
  records: MetadataRecord[];
}

const readDefault = (module: unknown): unknown =>
  typeof module === 'object' && module !== null && 'default' in module ? module.default : undefined;

export const loadMetadata = async (root: string, files: readonly string[]): Promise<LoadResult> => {
  const jiti = createJiti(join(root, 'package.json'), { moduleCache: false, tsconfigPaths: true });
  const issues: Issue[] = [];
  const records: MetadataRecord[] = [];

  for (const path of files.filter(isMetadataFile)) {
    try {
      const module = await jiti.import(join(root, path));
      const value = readDefault(module);
      if (value === undefined) {
        issues.push({
          message: 'O arquivo precisa exportar os metadados com export default.',
          path,
        });
      } else {
        records.push({ path, value });
      }
    } catch (error) {
      issues.push({
        message: `Falha ao carregar: ${error instanceof Error ? error.message : String(error)}`,
        path,
      });
    }
  }

  return { issues, records };
};
