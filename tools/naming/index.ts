export const kebabCasePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const pluginSlug = /^[a-z]+(?:ar|er|ir|or)(?:-[a-z0-9]+){2,}$/;

const toolImposedNames = new Set(['README.md']);

export const isKebabCase = (value: string): boolean => kebabCasePattern.test(value);

export const isValidFileName = (fileName: string): boolean =>
  toolImposedNames.has(fileName) || fileName.split('.').every(isKebabCase);

export const isValidPluginSlug = (slug: string): boolean => pluginSlug.test(slug);
