import { existsSync } from 'node:fs';
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { dirname, join, relative } from 'node:path';

import type { Issue } from '@/tools/issue';

import { toPosixPath } from '@/tools/architecture/areas';
import { bundleEntry } from '@/tools/build/bundle';
import {
  cachedCodePath,
  hashFiles,
  pruneCache,
  readCache,
  removeCache,
  writeCache,
} from '@/tools/build/cache';
import { checkAutodromoCompatibility } from '@/tools/build/compatibility';
import { lowerDestructuring } from '@/tools/build/destructuring';
import { discoverEntrypoints, type PluginEntrypoint } from '@/tools/build/entries';
import { computeFingerprint } from '@/tools/build/fingerprint';
import { createManifest, type ManifestArtifact, manifestFile } from '@/tools/build/manifest';
import { runWithConcurrency } from '@/tools/build/pool';
import { compileStyles, injectStyles, stylesheetPath } from '@/tools/build/styles';
import { listRepositoryFiles } from '@/tools/repository/files';

export interface BuildOptions {
  concurrency: number;
  filter?: string | undefined;
  root: string;
}

export interface BuildReport {
  artifacts: BuiltArtifact[];
  failures: Issue[];
}

interface BuiltArtifact extends ManifestArtifact {
  cached: boolean;
}

type EntryResult = { artifact: BuiltArtifact; ok: true } | { issue: Issue; ok: false };

export const distFolder = 'dist';

export const defaultConcurrency = (): number => Math.max(1, Math.min(4, availableParallelism()));

const normalizeFilter = (filter: string): string =>
  toPosixPath(filter)
    .replace(/^\.\//, '')
    .replace(/\/+$/, '')
    .replace(/\/(?:entry\.tsx?|plugin\.ts)$/, '');

const matchesFilter = ({ folder }: PluginEntrypoint, filter: string | undefined): boolean =>
  filter === undefined || folder === filter || folder.startsWith(`${filter}/`);

const findDuplicatedEntrypoints = (entries: readonly PluginEntrypoint[]): Issue[] => {
  const sources = new Map<string, string[]>();

  for (const { folder, source } of entries) {
    sources.set(folder, [...(sources.get(folder) ?? []), source]);
  }

  return [...sources]
    .filter(([, paths]) => paths.length > 1)
    .map(([folder, paths]) => ({
      message: `Pasta de plugin com mais de um entrypoint (${paths.join(', ')}); mantenha exatamente um entry.ts ou entry.tsx (EST-01).`,
      path: folder,
    }));
};

const toRootRelative = (root: string, paths: readonly string[]): string[] =>
  [...new Set(paths.map((path) => toPosixPath(relative(root, path))))].toSorted();

const compileEntry = async (
  root: string,
  entry: PluginEntrypoint,
  fingerprint: string,
): Promise<ManifestArtifact> => {
  const bundled = await bundleEntry(root, entry.source);
  const lowered = await lowerDestructuring(bundled.code);
  const styles = await compileStyles(root, lowered);
  const code = await injectStyles(`genius-style:${entry.folder}`, styles.css, lowered);
  const incompatibility = checkAutodromoCompatibility(code);

  if (incompatibility !== undefined) {
    throw new Error(incompatibility);
  }

  const inputs = await hashFiles(root, [
    ...bundled.inputs,
    ...toRootRelative(root, styles.dependencies),
  ]);
  const artifact = await writeCache(root, entry.folder, { code, fingerprint, inputs });

  return { ...artifact, output: entry.output, plugin: entry.folder, source: entry.source };
};

const processEntry = async (
  root: string,
  entry: PluginEntrypoint,
  fingerprint: string,
): Promise<EntryResult> => {
  const cached = await readCache(root, entry.folder, fingerprint);

  if (cached !== undefined) {
    return {
      artifact: {
        ...cached,
        cached: true,
        output: entry.output,
        plugin: entry.folder,
        source: entry.source,
      },
      ok: true,
    };
  }

  try {
    return {
      artifact: { ...(await compileEntry(root, entry, fingerprint)), cached: false },
      ok: true,
    };
  } catch (error) {
    await removeCache(root, entry.folder);
    return {
      issue: {
        message: error instanceof Error ? error.message : String(error),
        path: entry.source,
      },
      ok: false,
    };
  }
};

const publish = async (
  root: string,
  artifacts: readonly BuiltArtifact[],
  filter: string | undefined,
): Promise<void> => {
  const dist = join(root, distFolder);

  for (const artifact of artifacts) {
    const target = join(dist, artifact.output);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(cachedCodePath(root, artifact.plugin), target);
  }

  await mkdir(dist, { recursive: true });
  await writeFile(join(dist, manifestFile), createManifest(artifacts, filter));
};

export const buildPlugins = async ({
  concurrency,
  filter,
  root,
}: BuildOptions): Promise<BuildReport> => {
  await rm(join(root, distFolder), { force: true, recursive: true });

  const scope = filter === undefined ? undefined : normalizeFilter(filter);
  const entries = discoverEntrypoints(listRepositoryFiles(root)).filter((entry) =>
    matchesFilter(entry, scope),
  );

  if (scope !== undefined && entries.length === 0) {
    return {
      artifacts: [],
      failures: [{ message: 'Nenhum entrypoint corresponde ao filtro informado.', path: scope }],
    };
  }

  const duplicated = findDuplicatedEntrypoints(entries);

  if (duplicated.length > 0) {
    return { artifacts: [], failures: duplicated };
  }

  if (entries.length > 0 && !existsSync(join(root, stylesheetPath))) {
    return {
      artifacts: [],
      failures: [
        { message: 'Folha de estilos base do Tailwind ausente (ADR 0002).', path: stylesheetPath },
      ],
    };
  }

  const fingerprint = await computeFingerprint(root);
  const results = await runWithConcurrency(entries, concurrency, (entry) =>
    processEntry(root, entry, fingerprint),
  );
  const failures = results.flatMap((result) => (result.ok ? [] : [result.issue]));
  const artifacts = results.flatMap((result) => (result.ok ? [result.artifact] : []));

  if (failures.length > 0) {
    return { artifacts, failures };
  }

  await publish(root, artifacts, scope);

  if (scope === undefined) {
    await pruneCache(root, new Set(entries.map(({ folder }) => folder)));
  }

  return { artifacts, failures };
};
