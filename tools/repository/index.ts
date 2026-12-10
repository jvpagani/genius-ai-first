import { type MetadataReport, validateMetadata } from '@/tools/metadata';
import { loadMetadata } from '@/tools/metadata/loader';
import { listRepositoryFiles } from '@/tools/repository/files';
import { validateStructure } from '@/tools/structure';

export const validateRepository = async (root: string): Promise<MetadataReport> => {
  const files = listRepositoryFiles(root);
  const structureIssues = validateStructure(files);
  const loaded = await loadMetadata(root, files);
  const report = validateMetadata(loaded.records);

  return { ...report, issues: [...structureIssues, ...loaded.issues, ...report.issues] };
};
