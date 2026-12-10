import { isAbsolute, relative, resolve } from 'node:path';

import type { PluginEntry } from '@/tools/metadata';

import { toPosixPath } from '@/tools/architecture/areas';
import { isPluginFolder, outputPathOf } from '@/tools/build/entries';
import { productNames } from '@/tools/catalog/products';

export type Parsed<T> = { error: string } | { value: T };

export const originVariable = 'GENIUS_CDN_ORIGIN';

const safeHostname = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;

const escapeAttribute = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export const parseOrigin = (raw: string | undefined): Parsed<string> => {
  const value = raw?.trim() ?? '';

  if (value === '') {
    return {
      error: `Informe a origem pública dos bundles com --origin <https://dominio> ou pela variável ${originVariable} (ADR 0003).`,
    };
  }

  const url = URL.canParse(value) ? new URL(value) : undefined;
  const problem =
    url === undefined
      ? 'não é uma URL válida'
      : url.protocol !== 'https:'
        ? 'precisa usar https://'
        : url.username !== '' || url.password !== ''
          ? 'não pode conter usuário ou senha'
          : url.pathname !== '/' || /[?#]/.test(value)
            ? 'deve conter apenas protocolo e domínio, sem caminho, consulta ou fragmento'
            : safeHostname.test(url.hostname)
              ? undefined
              : 'o domínio só pode ter letras, números, hífens e pontos';

  return url === undefined || problem !== undefined
    ? { error: `Origem pública inválida: ${problem ?? ''}.` }
    : { value: url.origin };
};

export const resolvePluginFolder = (cwd: string, argument: string | undefined): Parsed<string> => {
  if (argument === undefined || argument.trim() === '') {
    return { error: 'Informe a pasta do plugin ou o caminho do plugin.ts.' };
  }

  const path = toPosixPath(relative(cwd, resolve(cwd, argument.trim()))).replace(
    /\/(?:entry\.tsx?|plugin\.ts)$/,
    '',
  );

  return isAbsolute(path) || !isPluginFolder(path)
    ? {
        error: `"${argument}" não é uma pasta de plugin (clients/<cliente>/<produto>/<slug> ou globals/<grupo>/<escopo>/<slug>).`,
      }
    : { value: path };
};

export const escapeCommentText = (value: string): string =>
  value
    .replaceAll(/\s+/g, ' ')
    .trim()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll(/-(?=-)/g, '- ');

export const createSnippet = ({ folder, metadata }: PluginEntry, origin: string): string => {
  const lines = [
    `Genius: ${folder}`,
    `Chamado: ${metadata.ticket}`,
    `Descrição: ${metadata.description}`,
    `Autor: ${metadata.author}`,
    `Criado em: ${metadata.createdAt}`,
    `Produto: ${productNames[metadata.product]} (${metadata.product})`,
    `Páginas: ${metadata.pages.join(', ')}`,
    `Status: ${metadata.status}`,
  ];

  return [
    '<!--',
    ...lines.map((line) => `  ${escapeCommentText(line)}`),
    '-->',
    `<script defer src="${escapeAttribute(`${origin}/${outputPathOf(folder)}`)}"></script>`,
  ].join('\n');
};
