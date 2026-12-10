import { describe, expect, it } from 'vitest';

import type { PluginEntry } from '@/tools/metadata';

import {
  createSnippet,
  escapeCommentText,
  parseOrigin,
  resolvePluginFolder,
} from '@/tools/snippet';

const plugin: PluginEntry = {
  folder: 'clients/acme/sd/exibir-aviso-topo',
  metadata: {
    author: 'Equipe Genius',
    createdAt: '2026-12-09',
    description: 'Exibe o aviso no topo.',
    pages: ['/', '/novos'],
    product: 'sd',
    status: 'active',
    ticket: 'GEN-1',
  },
  owner: 'clients/acme/sd',
  slug: 'exibir-aviso-topo',
};

describe('parseOrigin', () => {
  it.each([
    ['https://cdn.exemplo.com', 'https://cdn.exemplo.com'],
    [' https://cdn.exemplo.com/ ', 'https://cdn.exemplo.com'],
    ['https://cdn.exemplo.com:8443', 'https://cdn.exemplo.com:8443'],
  ])('aceita %j', (raw, expected) => {
    expect(parseOrigin(raw)).toStrictEqual({ value: expected });
  });

  it.each([
    [undefined, 'Informe a origem'],
    ['', 'Informe a origem'],
    ['cdn.exemplo.com', 'não é uma URL válida'],
    ['http://cdn.exemplo.com', 'https://'],
    ['https://cdn.exemplo.com/genius', 'sem caminho'],
    ['https://cdn.exemplo.com/?v=1', 'sem caminho'],
    ['https://cdn.exemplo.com/#x', 'sem caminho'],
    ['https://usuario@cdn.exemplo.com', 'usuário ou senha'],
  ])('recusa %j', (raw, expected) => {
    const result = parseOrigin(raw);

    expect('error' in result ? result.error : '').toContain(expected);
  });
});

describe('parseOrigin sem vazar o valor recebido', () => {
  const credential = ['https://', 'usuario', ':', 'segredo', '@cdn.exemplo.com'].join('');

  it.each([
    [credential, 'usuário ou senha'],
    ['https://cdn%22x.example', 'letras, números'],
    ['https://cdn%3Cx.example', 'não é uma URL válida'],
    ['https://cdn%20x.example', 'não é uma URL válida'],
    ['https://cdn.exemplo.com/caminho-secreto', 'sem caminho'],
    ['ftp://cdn.exemplo.com', 'https://'],
  ])('recusa %j informando só o motivo', (raw, reason) => {
    const result = parseOrigin(raw);
    const message = 'error' in result ? result.error : '';

    expect(message).toContain(reason);
    expect(message).not.toContain(raw);
    expect(message).not.toMatch(/usuario|segredo|caminho-secreto|cdn/);
  });

  it('recusa host que vira caractere inseguro para HTML depois de normalizado', () => {
    expect(new URL('https://cdn%22x.example').hostname).toBe('cdn"x.example');
    expect(parseOrigin('https://cdn%22x.example')).toHaveProperty('error');
  });

  it('aceita domínio internacionalizado já convertido para punycode', () => {
    expect(parseOrigin('https://exémplo.com')).toStrictEqual({
      value: 'https://xn--exmplo-cva.com',
    });
  });
});

describe('resolvePluginFolder', () => {
  const cwd = process.cwd();

  it.each([
    'clients/acme/sd/exibir-aviso-topo',
    'clients/acme/sd/exibir-aviso-topo/',
    './clients/acme/sd/exibir-aviso-topo/plugin.ts',
    'clients\\acme\\sd\\exibir-aviso-topo\\entry.tsx',
  ])('normaliza %j para a pasta do plugin', (argument) => {
    expect(resolvePluginFolder(cwd, argument)).toStrictEqual({
      value: 'clients/acme/sd/exibir-aviso-topo',
    });
  });

  it.each([undefined, '', 'clients/acme', 'src/ui/tw-merge', '../fora/a/b/c'])(
    'recusa %j',
    (argument) => {
      expect(resolvePluginFolder(cwd, argument)).toHaveProperty('error');
    },
  );
});

describe('escapeCommentText', () => {
  it('impede que valores fechem ou abram o comentário HTML', () => {
    expect(escapeCommentText('a --> b <!-- c --- d & e')).toBe(
      'a - -&gt; b &lt;!- - c - - - d &amp; e',
    );
    expect(escapeCommentText('linha\n  quebrada')).toBe('linha quebrada');
  });
});

describe('createSnippet', () => {
  it('gera comentário de rastreio e a tag com o caminho canônico', () => {
    expect(createSnippet(plugin, 'https://cdn.exemplo.com')).toBe(
      [
        '<!--',
        '  Genius: clients/acme/sd/exibir-aviso-topo',
        '  Chamado: GEN-1',
        '  Descrição: Exibe o aviso no topo.',
        '  Autor: Equipe Genius',
        '  Criado em: 2026-12-09',
        '  Produto: Showroom Digital (sd)',
        '  Páginas: /, /novos',
        '  Status: active',
        '-->',
        '<script defer src="https://cdn.exemplo.com/genius/clients/acme/sd/exibir-aviso-topo.js"></script>',
      ].join('\n'),
    );
  });

  it('escapa o atributo src como defesa em profundidade', () => {
    const snippet = createSnippet(plugin, 'https://cdn.exemplo.com"><script>alert(1)</script>');
    const tag = snippet.slice(snippet.lastIndexOf('\n') + 1);

    expect(tag).toBe(
      '<script defer src="https://cdn.exemplo.com&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;/genius/clients/acme/sd/exibir-aviso-topo.js"></script>',
    );
  });

  it('escapa valores do plugin.ts dentro do comentário', () => {
    const snippet = createSnippet(
      { ...plugin, metadata: { ...plugin.metadata, description: 'Fecha --> e abre <script>' } },
      'https://cdn.exemplo.com',
    );
    const comment = snippet.slice(0, snippet.indexOf('-->\n<script'));

    expect(comment).not.toContain('-->');
    expect(comment).not.toContain('<script');
    expect(comment).toContain('Fecha - -&gt; e abre &lt;script&gt;');
  });
});
