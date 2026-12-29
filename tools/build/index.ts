import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';

import type { Issue } from '@/tools/issue';

import { toPosixPath } from '@/tools/architecture/areas';
import { bundleEntry } from '@/tools/build/bundle';
import {
  type CachedArtifact,
  cachedCodePath,
  createSnapshotHasher,
  pruneCache,
  readCache,
  removeCache,
  writeCache,
} from '@/tools/build/cache';
import { checkAutodromoCompatibility } from '@/tools/build/compatibility';
import { lowerDestructuring } from '@/tools/build/destructuring';
import { discoverEntrypoints, type PluginEntrypoint } from '@/tools/build/entries';
import { copyFile, createFolder, removePath, writeFile } from '@/tools/build/files';
import { computeFingerprint, configurationPaths } from '@/tools/build/fingerprint';
import { createInputTracker, type InputTracker } from '@/tools/build/inputs';
import { createManifest, type ManifestArtifact, manifestFile } from '@/tools/build/manifest';
import { runWithConcurrency } from '@/tools/build/pool';
import { scopeBundle } from '@/tools/build/scoped-bundle';
import { scopeStyles } from '@/tools/build/scoped-styles';
import { findPrefixCollisions, stylePrefixOf } from '@/tools/build/style-prefix';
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

interface CompiledEntry {
  code: string;
  files: string[];
}

type EntryOutcome =
  | { artifact: CachedArtifact; status: 'cached' }
  | { compiled: CompiledEntry; status: 'compiled' }
  | { message: string; status: 'failed' };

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

const compileEntry = async (
  root: string,
  entry: PluginEntrypoint,
  tracker: InputTracker,
): Promise<CompiledEntry> => {
  const files = new Set<string>();
  const track = async (path: string): Promise<void> => {
    files.add(path);
    await tracker.track(path);
  };
  const prefix = stylePrefixOf(entry.folder);
  const bundled = await bundleEntry(root, entry.source, prefix, track);
  const lowered = await lowerDestructuring(bundled);
  const styles = scopeStyles((await compileStyles(root, lowered, track)).css, prefix);
  const scoped = scopeBundle(lowered, styles, prefix);
  const code = await injectStyles(`genius-style:${entry.folder}`, styles.css, scoped);
  const incompatibility = checkAutodromoCompatibility(code);

  if (incompatibility !== undefined) {
    throw new Error(incompatibility);
  }

  return { code, files: [...files] };
};

const processEntry = async (
  root: string,
  entry: PluginEntrypoint,
  tracker: InputTracker,
): Promise<EntryOutcome> => {
  try {
    return { compiled: await compileEntry(root, entry, tracker), status: 'compiled' };
  } catch (error) {
    return { message: error instanceof Error ? error.message : String(error), status: 'failed' };
  }
};

const listedPathLimit = 5;

const describeChanges = (names: readonly string[]): string => {
  const listed = names.toSorted().slice(0, listedPathLimit).join(', ');
  const hidden = names.length - listedPathLimit;
  const summary = hidden > 0 ? `${listed} e mais ${String(hidden)}` : listed;
  return `Arquivo alterado durante a compilação (${summary}); o resultado foi descartado. Rode o build novamente.`;
};

const storeEntry = async (
  root: string,
  entry: PluginEntrypoint,
  outcome: EntryOutcome,
  {
    changed,
    fingerprint,
    tracker,
  }: { changed: ReadonlySet<string>; fingerprint: string; tracker: InputTracker },
): Promise<EntryResult> => {
  const identity = { output: entry.output, plugin: entry.folder, source: entry.source };

  if (outcome.status === 'cached') {
    return { artifact: { ...outcome.artifact, ...identity, cached: true }, ok: true };
  }

  const outdated =
    outcome.status === 'compiled' ? outcome.compiled.files.filter((path) => changed.has(path)) : [];

  if (outcome.status === 'failed' || outdated.length > 0) {
    await removeCache(root, entry.folder);
    const message =
      outcome.status === 'failed' ? outcome.message : describeChanges(outdated.map(tracker.nameOf));
    return { issue: { message, path: entry.source }, ok: false };
  }

  const { code, files } = outcome.compiled;
  const inputs = await tracker.hashTracked(files);
  const artifact = await writeCache(root, entry.folder, { code, fingerprint, inputs });

  return { artifact: { ...artifact, ...identity, cached: false }, ok: true };
};

const publish = async (
  root: string,
  artifacts: readonly BuiltArtifact[],
  filter: string | undefined,
): Promise<void> => {
  const dist = join(root, distFolder);

  for (const artifact of artifacts) {
    const target = join(dist, artifact.output);
    await createFolder(dirname(target));
    await copyFile(cachedCodePath(root, artifact.plugin), target);
  }

  await createFolder(dist);
  await writeFile(join(dist, manifestFile), createManifest(artifacts, filter));
};

export const buildPlugins = async ({
  concurrency,
  filter,
  root,
}: BuildOptions): Promise<BuildReport> => {
  await removePath(join(root, distFolder));

  const scope = filter === undefined ? undefined : normalizeFilter(filter);
  const discovered = discoverEntrypoints(listRepositoryFiles(root));
  const entries = discovered.filter((entry) => matchesFilter(entry, scope));

  if (scope !== undefined && entries.length === 0) {
    return {
      artifacts: [],
      failures: [{ message: 'Nenhum entrypoint corresponde ao filtro informado.', path: scope }],
    };
  }

  const conflicts = [...findDuplicatedEntrypoints(entries), ...findPrefixCollisions(discovered)];

  if (conflicts.length > 0) {
    return { artifacts: [], failures: conflicts };
  }

  if (entries.length > 0 && !existsSync(join(root, stylesheetPath))) {
    return {
      artifacts: [],
      failures: [
        { message: 'Folha de estilos base do Tailwind ausente (ADR 0002).', path: stylesheetPath },
      ],
    };
  }

  const tracker = createInputTracker(root);
  const fingerprint = await computeFingerprint(root, tracker);
  const snapshotHasher = createSnapshotHasher(root);
  const validated = await runWithConcurrency(entries, concurrency, async (entry) => ({
    cached: await readCache(root, entry.folder, fingerprint, snapshotHasher),
    entry,
  }));
  const processed = await runWithConcurrency(validated, concurrency, async ({ cached, entry }) => ({
    entry,
    outcome:
      cached === undefined
        ? await processEntry(root, entry, tracker)
        : ({ artifact: cached, status: 'cached' } as const),
  }));
  const configuration = configurationPaths(root);
  const changed = new Set(
    await tracker.findChanged([
      ...configuration,
      ...processed.flatMap(({ outcome }) =>
        outcome.status === 'compiled' ? outcome.compiled.files : [],
      ),
    ]),
  );
  const changedConfiguration = configuration.filter((path) => changed.has(path));

  if (changedConfiguration.length > 0) {
    return {
      artifacts: [],
      failures: changedConfiguration.map((path) => ({
        message: describeChanges([tracker.nameOf(path)]),
        path: tracker.nameOf(path),
      })),
    };
  }

  const results = await runWithConcurrency(processed, concurrency, ({ entry, outcome }) =>
    storeEntry(root, entry, outcome, { changed, fingerprint, tracker }),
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
