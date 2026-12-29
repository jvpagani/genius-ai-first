import { createHash } from 'node:crypto';

import type { PluginEntrypoint } from '@/tools/build/entries';
import type { Issue } from '@/tools/issue';

const digestLength = 12;

export const stylePrefixOf = (folder: string): string => {
  const digest = BigInt(`0x${createHash('sha256').update(folder).digest('hex')}`).toString(36);
  return `tw-${digest.padStart(digestLength, '0').slice(-digestLength)}`;
};

export const findPrefixCollisions = (
  entries: readonly PluginEntrypoint[],
  prefixOf: (folder: string) => string = stylePrefixOf,
): Issue[] => {
  const owners = new Map<string, string>();

  return entries.flatMap(({ folder }) => {
    const prefix = prefixOf(folder);
    const owner = owners.get(prefix);

    if (owner === undefined || owner === folder) {
      owners.set(prefix, folder);
      return [];
    }

    return [
      {
        message: `Prefixo de estilos "${prefix}" colide com o de ${owner}; renomeie a pasta do plugin que ainda não foi publicado (ADR 0005).`,
        path: folder,
      },
    ];
  });
};
