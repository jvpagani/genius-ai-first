const clientMetadataPath = /^clients\/[^/]+\/client\.ts$/;

const pluginMetadataPath = /^(?:clients|globals)\/[^/]+\/[^/]+\/[^/]+\/plugin\.ts$/;

export const isClientMetadataFile = (path: string): boolean => clientMetadataPath.test(path);

export const isPluginMetadataFile = (path: string): boolean => pluginMetadataPath.test(path);

export const isMetadataFile = (path: string): boolean =>
  isClientMetadataFile(path) || isPluginMetadataFile(path);
