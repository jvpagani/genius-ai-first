export interface PluginEntrypoint {
  folder: string;
  output: string;
  source: string;
}

const entryPath = /^((?:clients|globals)\/[^/]+\/[^/]+\/[^/]+)\/entry\.tsx?$/;

const pluginFolderPath = /^(?:clients|globals)\/[^/]+\/[^/]+\/[^/]+$/;

const publicPrefix = 'genius';

export const isPluginFolder = (folder: string): boolean => pluginFolderPath.test(folder);

export const outputPathOf = (folder: string): string => `${publicPrefix}/${folder}.js`;

export const discoverEntrypoints = (files: readonly string[]): PluginEntrypoint[] =>
  files
    .flatMap((source) => {
      const folder = entryPath.exec(source)?.[1];
      return folder === undefined ? [] : [{ folder, output: outputPathOf(folder), source }];
    })
    .toSorted((first, second) => (first.source < second.source ? -1 : 1));
