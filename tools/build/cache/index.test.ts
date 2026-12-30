import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  cacheFolder,
  createSnapshotHasher,
  hashContent,
  hashFiles,
  pruneCache,
  readCache,
  writeCache,
} from '@/tools/build/cache';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const folder = 'clients/acme/sd/exibir-aviso-topo';

const cachedRepository = async () => {
  const root = createTemporaryRepository({ 'src/core/index.ts': 'export const a = 1;\n' });
  const inputs = await hashFiles(root, ['src/core/index.ts']);
  const artifact = await writeCache(root, folder, {
    code: 'console.log(1);',
    fingerprint: 'v1',
    inputs,
  });
  return { artifact, root };
};

describe('cache do build', () => {
  it('reaproveita quando impressão digital e conteúdo das entradas coincidem', async () => {
    const { artifact, root } = await cachedRepository();

    expect(artifact).toStrictEqual({ bytes: 15, sha256: hashContent('console.log(1);') });
    expect(await readCache(root, folder, 'v1')).toStrictEqual(artifact);
  });

  it('invalida quando a impressão digital muda', async () => {
    const { root } = await cachedRepository();

    expect(await readCache(root, folder, 'v2')).toBeUndefined();
  });

  it('invalida quando o conteúdo de uma entrada muda ou some', async () => {
    const { root } = await cachedRepository();

    writeFileSync(join(root, 'src/core/index.ts'), 'export const a = 2;\n');

    expect(await readCache(root, folder, 'v1')).toBeUndefined();

    rmSync(join(root, 'src/core/index.ts'));

    expect(await readCache(root, folder, 'v1')).toBeUndefined();
  });

  it('propaga erro de leitura que não seja arquivo ausente', async () => {
    const { root } = await cachedRepository();

    rmSync(join(root, 'src/core/index.ts'));
    mkdirSync(join(root, 'src/core/index.ts'));

    await expect(readCache(root, folder, 'v1')).rejects.toThrow('EISDIR');
    await expect(readCache(root, folder, 'v1', createSnapshotHasher(root))).rejects.toThrow(
      'EISDIR',
    );
  });

  it('ignora registro corrompido ou bundle adulterado', async () => {
    const corrupted = await cachedRepository();
    const tampered = await cachedRepository();

    writeFileSync(join(corrupted.root, cacheFolder, folder, 'record.json'), '{ quebrado');
    writeFileSync(join(tampered.root, cacheFolder, folder, 'bundle.js'), 'outro();');

    expect(await readCache(corrupted.root, folder, 'v1')).toBeUndefined();
    expect(await readCache(tampered.root, folder, 'v1')).toBeUndefined();
  });

  it('remove apenas entradas que não devem ser mantidas', async () => {
    const { root } = await cachedRepository();

    await pruneCache(root, new Set([folder]));
    expect(await readCache(root, folder, 'v1')).toBeDefined();

    await pruneCache(root, new Set());
    expect(await readCache(root, folder, 'v1')).toBeUndefined();
  });
});
