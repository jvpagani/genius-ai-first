export interface ManifestArtifact {
  bytes: number;
  output: string;
  plugin: string;
  sha256: string;
  source: string;
}

export const manifestFile = 'manifest.json';

export const createManifest = (
  artifacts: readonly ManifestArtifact[],
  filter: string | undefined,
): string =>
  `${JSON.stringify(
    {
      artifacts: artifacts
        .toSorted((first, second) => (first.output < second.output ? -1 : 1))
        .map(({ bytes, output, plugin, sha256, source }) => ({
          bytes,
          output,
          plugin,
          sha256,
          source,
        })),
      filter: filter ?? null,
      version: 1,
    },
    null,
    2,
  )}\n`;
