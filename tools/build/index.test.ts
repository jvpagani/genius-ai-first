import type * as FileSystem from 'node:fs/promises';

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as z from 'zod';

import { toPosixPath } from '@/tools/architecture/areas';
import { buildPlugins, type BuildReport } from '@/tools/build';
import { cacheFolder } from '@/tools/build/cache';
import { openFileLimit } from '@/tools/build/files';
import { stylePrefixOf } from '@/tools/build/style-prefix';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

interface DiskActivity {
  afterRead?: ((path: string) => void) | undefined;
  open: number;
  peak: number;
  reads: string[];
}

const disk = vi.hoisted((): DiskActivity => ({ open: 0, peak: 0, reads: [] }));

vi.mock('node:fs/promises', async (importOriginal) => {
  const original = await importOriginal<typeof FileSystem>();
  const tracked =
    <Args extends unknown[], Result>(operation: (...args: Args) => Promise<Result>) =>
    async (...args: Args): Promise<Result> => {
      disk.open += 1;
      disk.peak = Math.max(disk.peak, disk.open);
      try {
        return await operation(...args);
      } finally {
        disk.open -= 1;
      }
    };

  return {
    ...original,
    copyFile: tracked(original.copyFile),
    readdir: tracked(original.readdir),
    readFile: tracked(async (path: string, encoding: BufferEncoding | null = null) => {
      const content = await original.readFile(path, encoding);
      disk.reads.push(toPosixPath(path));
      disk.afterRead?.(toPosixPath(path));
      return content;
    }),
    rm: tracked(original.rm),
    writeFile: tracked(original.writeFile),
  };
});

afterEach(() => {
  disk.afterRead = undefined;
  removeTemporaryRepositories();
});

const projectFiles = [
  'tsconfig.json',
  'src/ui/index.ts',
  'src/ui/styles/index.css',
  'src/ui/tw-merge/index.ts',
];

const project = Object.fromEntries(
  projectFiles.map((path) => [path, readFileSync(join(process.cwd(), path), 'utf8')]),
);

const alpha = 'clients/acme/sd/exibir-aviso-topo';
const beta = 'clients/acme/sd/contar-cliques-botao';
const gamma = 'globals/produtos/ws/exibir-selo-rodape';

const prefix = stylePrefixOf(alpha);

const repository = (files: Readonly<Record<string, string>>): string =>
  createTemporaryRepository({ ...project, ...files });

const graphRepository = (): string =>
  repository({
    [`${alpha}/entry.ts`]: `import { saudar } from '@/plugins/saudacao';\nconsole.log(saudar('Ana'));\n`,
    [`${beta}/entry.ts`]: `import { contar } from '@/plugins/contador';\nconsole.log(contar(2));\n`,
    'src/core/formatar/index.ts': `export const formatar = (texto: string): string => texto.toUpperCase();\n`,
    'src/core/index.ts': `export { formatar } from '@/core/formatar';\n`,
    'src/plugins/contador/index.ts': `export const contar = (total: number): string => \`total: \${String(total)}\`;\n`,
    'src/plugins/saudacao/index.ts': `import { formatar } from '@/core';\nexport const saudar = (nome: string): string => formatar(\`olá, \${nome}\`);\n`,
  });

const build = (root: string, filter?: string) => buildPlugins({ concurrency: 2, filter, root });

const readDist = (root: string, path: string): string =>
  readFileSync(join(root, 'dist', path), 'utf8');

const listDist = (root: string): string[] =>
  readdirSync(join(root, 'dist'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => toPosixPath(join(entry.parentPath, entry.name)).split('/dist/')[1] ?? '')
    .toSorted();

const failuresOf = (report: BuildReport): string[] => report.failures.map(({ path }) => path);

const cachedFolders = (artifacts: readonly { cached: boolean; plugin: string }[]) =>
  Object.fromEntries(artifacts.map(({ cached, plugin }) => [plugin, cached]));

const injectedCss = async (code: string): Promise<string> => {
  const { Window } = await import('happy-dom');
  const window = new Window({
    settings: {
      enableJavaScriptEvaluation: true,
      suppressInsecureJavaScriptEnvironmentWarning: true,
    },
  });
  window.eval(code);
  const css = window.document.querySelector('style')?.textContent ?? '';
  const classes = window.document.body.className;
  await window.happyDOM.close();
  return `${classes}\n${css}`;
};

const runIsolated = (code: string) => {
  const logs: unknown[] = [];
  const sandbox: Record<string, unknown> = {
    console: {
      log: (...values: unknown[]) => {
        logs.push(...values);
      },
    },
  };
  const before = Object.keys(sandbox);
  runInNewContext(code, sandbox);
  return { globals: Object.keys(sandbox).filter((key) => !before.includes(key)), logs };
};

describe('buildPlugins', { timeout: 30_000 }, () => {
  it('funciona sem entrypoints e grava manifesto vazio', async () => {
    const root = createTemporaryRepository({ 'README.md': '# vazio\n' });

    const report = await build(root);

    expect(report).toStrictEqual({ artifacts: [], failures: [] });
    expect(JSON.parse(readDist(root, 'manifest.json'))).toStrictEqual({
      artifacts: [],
      filter: null,
      version: 1,
    });
  });

  it('compila somente entrypoints de clients/ e globals/ em IIFE sem globais nem ?? e ?.', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]: `import { ler } from '@/clients/acme/sd/exibir-aviso-topo/ler-titulo';\nconst config: { titulo?: { texto?: string } } = {};\nconsole.log(ler(config.titulo?.texto ?? 'padrão'));\n`,
      [`${alpha}/ler-titulo/index.ts`]: `export const ler = (texto: string): string => texto.trim();\n`,
      [`${alpha}/plugin.ts`]: 'export default {};\n',
      [`${gamma}/entry.tsx`]: `console.log('global');\n`,
      'src/core/index.ts': `export const solto = 1;\n`,
    });

    const report = await build(root);

    expect(report.failures).toStrictEqual([]);
    expect(listDist(root)).toStrictEqual([
      `genius/${alpha}.js`,
      `genius/${gamma}.js`,
      'manifest.json',
    ]);

    const code = readDist(root, `genius/${alpha}.js`);
    expect(code).not.toMatch(/\?\?|\?\./);
    expect(runIsolated(code)).toStrictEqual({ globals: [], logs: ['padrão'] });
  });

  it('reaproveita o cache e gera manifesto idêntico para a mesma entrada', async () => {
    const root = graphRepository();

    const first = await build(root);
    const manifest = readDist(root, 'manifest.json');
    const bundle = readDist(root, `genius/${alpha}.js`);
    const second = await build(root);

    expect(cachedFolders(first.artifacts)).toStrictEqual({ [alpha]: false, [beta]: false });
    expect(cachedFolders(second.artifacts)).toStrictEqual({ [alpha]: true, [beta]: true });
    expect(readDist(root, 'manifest.json')).toBe(manifest);
    expect(readDist(root, `genius/${alpha}.js`)).toBe(bundle);
    expect(JSON.parse(manifest)).toMatchObject({
      artifacts: [
        { output: `genius/${beta}.js`, plugin: beta, source: `${beta}/entry.ts` },
        { output: `genius/${alpha}.js`, plugin: alpha, source: `${alpha}/entry.ts` },
      ],
    });
  });

  it('recompila todos e apenas os dependentes de uma dependência indireta alterada', async () => {
    const root = graphRepository();
    await build(root);

    writeFileSync(
      join(root, 'src/core/formatar/index.ts'),
      `export const formatar = (texto: string): string => texto.toLowerCase();\n`,
    );
    const report = await build(root);

    expect(cachedFolders(report.artifacts)).toStrictEqual({ [alpha]: false, [beta]: true });
    expect(runIsolated(readDist(root, `genius/${alpha}.js`)).logs).toStrictEqual(['olá, ana']);
  });

  it('usa o conteúdo, e não a data de modificação, para invalidar o cache', async () => {
    const root = graphRepository();
    await build(root);

    const future = new Date(Date.now() + 60_000);
    utimesSync(join(root, 'src/core/formatar/index.ts'), future, future);
    const report = await build(root);

    expect(cachedFolders(report.artifacts)).toStrictEqual({ [alpha]: true, [beta]: true });
  });

  it('invalida tudo quando a configuração do projeto muda e ignora o cache adulterado', async () => {
    const root = graphRepository();
    await build(root);

    writeFileSync(join(root, `${cacheFolder}/${beta}/bundle.js`), 'adulterado();');
    const tampered = await build(root);
    writeFileSync(join(root, 'tsconfig.json'), `${project['tsconfig.json'] ?? ''}\n`);
    const reconfigured = await build(root);

    expect(cachedFolders(tampered.artifacts)).toStrictEqual({ [alpha]: true, [beta]: false });
    expect(cachedFolders(reconfigured.artifacts)).toStrictEqual({
      [alpha]: false,
      [beta]: false,
    });
  });

  it('falha de forma dura sem gravar cache, manifesto nem bundle antigo servível', async () => {
    const root = graphRepository();
    await build(root);
    expect(existsSync(join(root, 'dist', `genius/${alpha}.js`))).toBe(true);

    writeFileSync(join(root, `${alpha}/entry.ts`), `const quebrado = ;\n`);
    const report = await build(root);

    expect(report.failures).toHaveLength(1);
    expect(report.failures[0]?.path).toBe(`${alpha}/entry.ts`);
    expect(report.failures[0]?.message).toContain('Falha de compilação');
    expect(existsSync(join(root, 'dist'))).toBe(false);
    expect(existsSync(join(root, cacheFolder, alpha))).toBe(false);
    expect(existsSync(join(root, cacheFolder, beta, 'record.json'))).toBe(true);
  });

  it('recusa bundle com sintaxe que o validador do Autódromo rejeita (ATD-06)', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]: 'console.log(String.raw`\\unicode`);\n',
      [`${beta}/entry.ts`]: `console.log('ok');\n`,
    });

    const report = await build(root);

    expect(failuresOf(report)).toStrictEqual([`${alpha}/entry.ts`]);
    expect(report.failures[0]?.message).toContain('ATD-06');
    expect(existsSync(join(root, 'dist'))).toBe(false);
    expect(existsSync(join(root, cacheFolder, alpha))).toBe(false);
  });

  it('impede código de Node e de tools/ em bundle de navegador', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]: `import { readFileSync } from 'node:fs';\nconsole.log(readFileSync);\n`,
      [`${beta}/entry.ts`]: `import { productCodes } from '@/tools/catalog/products';\nconsole.log(productCodes);\n`,
      'tools/catalog/products/index.ts': `export const productCodes = ['sd'];\n`,
    });

    const report = await build(root);
    const messages = Object.fromEntries(
      report.failures.map(({ message, path }) => [path, message]),
    );

    expect(messages[`${alpha}/entry.ts`]).toContain('node:fs');
    expect(messages[`${beta}/entry.ts`]).toContain('EST-02');
  });

  it('gera Preact, Lucide, twMerge e useState desestruturado com CSS prefixado e injetado uma única vez', async () => {
    const root = repository({
      [`${alpha}/entry.tsx`]: [
        `import { Check } from 'lucide-preact';`,
        `import { render } from 'preact';`,
        `import { useState } from 'preact/hooks';`,
        `import { twMerge } from '@/ui';`,
        `const Aviso = ({ destaque }: { destaque: boolean }) => {`,
        `  const inicial = destaque;`,
        `  const [aberto, definirAberto] = useState(inicial);`,
        `  return (`,
        `    <p className={twMerge('tw:flex tw:p-2', aberto && 'tw:p-4 tw:hover:bg-red-500')} onClick={() => { definirAberto(!aberto); }}>`,
        `      <Check />`,
        `      {aberto ? 'Fechar' : 'Abrir'}`,
        `    </p>`,
        `  );`,
        `};`,
        `const destino = document.createElement('div');`,
        `destino.id = 'genius-aviso';`,
        `document.body.append(destino);`,
        `render(<Aviso destaque />, destino);`,
        '',
      ].join('\n'),
    });

    const report = await build(root);

    expect(report.failures).toStrictEqual([]);
    const code = readDist(root, `genius/${alpha}.js`);
    expect(code).toContain(
      `.${prefix}\\\\:p-4{padding:calc(var(--${prefix}-spacing) * 4)!important}`,
    );
    expect(code).toContain(`.${prefix}\\\\:hover\\\\:bg-red-500:hover`);
    expect(code).not.toMatch(/[{}]\.flex\{/);
    expect(code).not.toContain('preflight');

    const { Window } = await import('happy-dom');
    const window = new Window({
      settings: {
        enableJavaScriptEvaluation: true,
        suppressInsecureJavaScriptEnvironmentWarning: true,
      },
    });
    const before = Object.keys(window);
    window.eval(code);
    window.eval(code);

    expect(window.document.querySelectorAll('style')).toHaveLength(1);
    expect(window.document.querySelectorAll('p')).toHaveLength(2);
    expect(window.document.querySelector('p')?.className).toBe(
      `${prefix}:flex ${prefix}:p-4 ${prefix}:hover:bg-red-500`,
    );
    expect(window.document.querySelector('p')?.textContent).toBe('Fechar');
    expect(window.document.querySelector('p svg.lucide')).not.toBeNull();
    const created = Object.keys(window).filter(
      (key) => !before.includes(key) && window.document.getElementById(key) === null,
    );
    expect(created).toStrictEqual([]);
    await window.happyDOM.close();
  });

  it('rebaixa desestruturação em declarações para passar no validador do Autódromo (ADR 0004)', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]: `const origem = { titulo: 'Aviso', itens: new Set(['a', 'b']) };\nconst tamanho = origem.titulo.length;\nconst { titulo } = origem;\nconst [primeiro, segundo] = origem.itens;\nconsole.log(titulo, tamanho, primeiro, segundo);\n`,
    });

    const report = await build(root);

    expect(report.failures).toStrictEqual([]);
    expect(runIsolated(readDist(root, `genius/${alpha}.js`))).toStrictEqual({
      globals: [],
      logs: ['Aviso', 5, 'a', 'b'],
    });
  });

  it('falha antes de compilar quando a pasta tem entry.ts e entry.tsx', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]: `console.log('ts');\n`,
      [`${alpha}/entry.tsx`]: `console.log('tsx');\n`,
      [`${beta}/entry.ts`]: `console.log('ok');\n`,
    });

    const report = await build(root);

    expect(failuresOf(report)).toStrictEqual([alpha]);
    expect(report.failures[0]?.message).toContain(`${alpha}/entry.ts, ${alpha}/entry.tsx`);
    expect(existsSync(join(root, 'dist'))).toBe(false);
    expect(existsSync(join(root, cacheFolder))).toBe(false);
  });

  it('gera a regra de classes com conteúdo não ASCII escapado no bundle', async () => {
    const root = repository({
      [`${alpha}/entry.tsx`]: `document.body.className = "tw:before:content-['→']";\n`,
    });

    const report = await build(root);

    expect(report.failures).toStrictEqual([]);
    const code = readDist(root, `genius/${alpha}.js`);
    expect(code).not.toContain('→');

    const { Window } = await import('happy-dom');
    const window = new Window({
      settings: {
        enableJavaScriptEvaluation: true,
        suppressInsecureJavaScriptEnvironmentWarning: true,
      },
    });
    window.eval(code);
    const css = window.document.querySelector('style')?.textContent ?? '';
    await window.happyDOM.close();

    expect(css).toContain(`.${prefix}${String.raw`\:before\:content-\[\'\2192\'\]:before{`}`);
    expect(css).toMatch(new RegExp(`--${prefix}-content:${String.raw`\s*"\\2192"\s*!important`}`));
  });

  it.each([
    [
      'string com barra invertida literal',
      String.raw`document.body.className = "tw:before:content-['hello\\_world'] tw:flex";`,
    ],
    [
      'template String.raw',
      'document.body.className = String.raw`' +
        String.raw`tw:before:content-['hello\_world'] tw:flex` +
        '`;',
    ],
  ])('gera a regra exata para classe com barra invertida (%s)', async (_label, source) => {
    const root = repository({ [`${alpha}/entry.tsx`]: `${source}\n` });

    const report = await build(root);

    expect(report.failures).toStrictEqual([]);
    const [classes, css] = (await injectedCss(readDist(root, `genius/${alpha}.js`))).split('\n');
    expect(classes).toBe(`${prefix}${String.raw`:before:content-['hello\_world']`} ${prefix}:flex`);
    expect(css).toContain(
      `.${prefix}${String.raw`\:before\:content-\[\'hello\\_world\'\]:before{`}`,
    );
    expect(css).toMatch(
      new RegExp(`--${prefix}-content:${String.raw`\s*"hello_world"\s*!important`}`),
    );
    expect(css).not.toContain('hello world');
    expect(css).toContain(`.${prefix}\\:flex{`);
  });

  it.each([
    [
      'innerHTML',
      `document.body.innerHTML = '<div class="tw:flex tw:p-2"><span class="tw:font-bold">oi</span></div>';`,
      ['flex', 'p-2', 'font-bold'],
    ],
    [
      'insertAdjacentHTML com template',
      'const n = document.title.length;\ndocument.body.insertAdjacentHTML("beforeend", `<p class="tw:text-sm tw:mt-4">${String(n)}</p>`);',
      ['text-sm', 'mt-4'],
    ],
    [
      'dangerouslySetInnerHTML do Preact',
      "import { render } from 'preact';\nrender(<div dangerouslySetInnerHTML={{ __html: '<svg class=\"tw:size-4\"></svg>' }} />, document.body);",
      ['size-4'],
    ],
  ])(
    'gera as regras de classes em marcação dentro de strings (%s)',
    async (_label, source, rules) => {
      const root = repository({ [`${alpha}/entry.tsx`]: `${source}\n` });

      const report = await build(root);

      expect(report.failures).toStrictEqual([]);
      const css = await injectedCss(readDist(root, `genius/${alpha}.js`));
      for (const rule of rules) {
        expect(css).toContain(`.${prefix}\\:${rule}{`);
      }
    },
  );

  it('falha de forma dura com classe tw: montada dinamicamente em marcação', async () => {
    const root = repository({
      [`${alpha}/entry.ts`]:
        'const largura = document.title.length;\ndocument.body.innerHTML = `<p class="tw:w-[${String(largura)}px]"></p>`;\n',
    });

    const report = await build(root);

    expect(failuresOf(report)).toStrictEqual([`${alpha}/entry.ts`]);
    expect(report.failures[0]?.message).toContain('montada dinamicamente');
    expect(existsSync(join(root, 'dist'))).toBe(false);
  });

  describe('com dois plugins na mesma página', () => {
    const stylesheet = 'src/ui/styles/index.css';
    const withTheme = (theme: string): string => `${project[stylesheet] ?? ''}${theme}`;

    const openPage = async () => {
      const { Window } = await import('happy-dom');
      return new Window({
        settings: {
          enableJavaScriptEvaluation: true,
          suppressInsecureJavaScriptEnvironmentWarning: true,
        },
      });
    };

    const globalNamesOf = (css: string): string[] => [
      ...new Set(
        [
          ...css.matchAll(/\.((?:\\.|[a-z])(?:\\.|[\w-])*)/g),
          ...css.matchAll(/(--[\w-]+)/g),
          ...css.matchAll(/@keyframes ([\w-]+)/g),
          ...css.matchAll(/@layer ([^;{]+)/g),
        ].flatMap(([, name]) => name?.split(',') ?? []),
      ),
    ];

    it('não compartilha classe, variável, animação, camada nem @property entre os bundles', async () => {
      const classes =
        'tw:p-2 tw:md:p-8 tw:hover:shadow-lg tw:translate-x-2 tw:animate-spin tw:bg-red-500 tw:group';
      const root = repository({
        [`${alpha}/entry.ts`]: `document.body.insertAdjacentHTML('beforeend', '<p id="a" class="${classes}">a</p>');\n`,
        [`${beta}/entry.ts`]: `document.body.insertAdjacentHTML('beforeend', '<p id="b" class="${classes}">b</p>');\n`,
      });

      expect((await build(root)).failures).toStrictEqual([]);
      const window = await openPage();
      window.eval(readDist(root, `genius/${alpha}.js`));
      window.eval(readDist(root, `genius/${beta}.js`));
      const [first = [], second = []] = [...window.document.querySelectorAll('style')].map(
        ({ textContent }) => globalNamesOf(textContent),
      );
      const applied = ['a', 'b'].map(
        (id) => window.document.getElementById(id)?.className.split(' ') ?? [],
      );
      await window.happyDOM.close();

      expect(first.length).toBeGreaterThan(20);
      expect(second).toHaveLength(first.length);
      expect(first.filter((name) => second.includes(name))).toStrictEqual([]);
      expect(applied[0]?.filter((name) => applied[1]?.includes(name))).toStrictEqual(['tw:group']);
    });

    it.each([
      ['A antes de B', [alpha, beta]],
      ['B antes de A', [beta, alpha]],
    ])('preserva o estilo com temas de versões diferentes (%s)', async (_label, order) => {
      const root = repository({
        [`${alpha}/entry.ts`]: `document.body.insertAdjacentHTML('beforeend', '<p id="a" class="tw:p-2 tw:sm:p-8">a</p>');\n`,
        [`${beta}/entry.ts`]: `document.body.insertAdjacentHTML('beforeend', '<p id="b" class="tw:p-2">b</p>');\n`,
      });
      writeFileSync(join(root, stylesheet), withTheme('@theme { --spacing: 4px; }\n'));
      await build(root, alpha);
      const codes = new Map([[alpha, readDist(root, `genius/${alpha}.js`)]]);
      writeFileSync(join(root, stylesheet), withTheme('@theme { --spacing: 10px; }\n'));
      await build(root, beta);
      codes.set(beta, readDist(root, `genius/${beta}.js`));

      const window = await openPage();
      for (const plugin of order) {
        window.eval(codes.get(plugin) ?? '');
      }
      const classesOf = (id: string) => window.document.getElementById(id)?.className ?? '';
      const css = [...window.document.querySelectorAll('style')]
        .map(({ textContent }) => textContent)
        .join('');
      const applied = [classesOf('a'), classesOf('b')];
      await window.happyDOM.close();

      expect(applied).toStrictEqual([
        `${prefix}:p-2 ${prefix}:sm:p-8`,
        `${stylePrefixOf(beta)}:p-2`,
      ]);
      expect(css).toContain(`--${prefix}-spacing: 4px`);
      expect(css).toContain(`--${stylePrefixOf(beta)}-spacing: 10px`);
      expect(css).not.toMatch(/--tw-spacing|\.tw\\:/);
    });

    it('resolve conflitos com twMerge, inclusive com classes do canal na mesma string', async () => {
      const root = repository({
        [`${alpha}/entry.ts`]: `import { twMerge } from '@/ui';\nconst ativo = document.title === '';\ndocument.body.className = twMerge('cartao tw:p-2 tw:hover:p-2', ativo && 'tw:p-4 tw:hover:p-8');\ndocument.body.title = twMerge('tw:m-2', 'tw:m-4');\n`,
      });

      const report = await build(root);

      expect(report.failures).toStrictEqual([]);
      expect((await injectedCss(readDist(root, `genius/${alpha}.js`))).split('\n')[0]).toBe(
        `cartao ${prefix}:p-4 ${prefix}:hover:p-8`,
      );
    });

    const novo = "const novo = document.title === '';\n";

    it.each([
      [
        'marcação condicional aninhada',
        `${novo}document.body.innerHTML = \`<div class="tw:grid">\${novo ? \`<span class="tw:flex">Oferta</span>\` : ''}</div>\`;`,
        ['grid', 'flex'],
      ],
      [
        'ícone constante reutilizado',
        `const icone = '<svg class="tw:size-4"></svg>';\nfor (const nome of ['a', 'b']) document.body.insertAdjacentHTML('beforeend', \`<button class="tw:p-2">\${icone} \${nome}</button><i>\${icone}</i>\`);`,
        ['p-2', 'size-4'],
      ],
      [
        'função que devolve marcação',
        `const selo = (texto: string) => \`<b class="tw:font-bold">\${texto}</b>\`;\ndocument.body.innerHTML = \`<p class="tw:p-2">\${selo('x')} \${selo('y')}</p>\`;`,
        ['p-2', 'font-bold'],
      ],
      [
        'concatenação condicional',
        `${novo}document.body.innerHTML = '<div class="tw:grid">' + (novo ? '<span class="tw:flex">x</span>' : '') + '</div>';`,
        ['grid', 'flex'],
      ],
      [
        'lista acumulada',
        `let itens = '';\nfor (const nome of ['a', 'b']) itens += \`<li class="tw:p-2">\${nome}</li>\`;\ndocument.body.innerHTML = \`<ul class="tw:grid">\${itens}</ul>\`;`,
        ['grid', 'p-2'],
      ],
      [
        'dangerouslySetInnerHTML aninhado',
        `import { render } from 'preact';\n${novo}render(<div dangerouslySetInnerHTML={{ __html: \`<p class="tw:p-2">\${novo ? \`<b class="cartao tw:flex">Novo</b>\` : ''}</p>\` }} />, document.body);`,
        ['p-2', 'flex'],
      ],
      [
        'slots com nome de atributo de texto',
        `import { render } from 'preact';\nconst Cartao = ({ estilos }: { estilos: Record<string, string> }) => <p class={estilos['title']}><b class={estilos['children']} /><i class={estilos['alt']} /><u class={estilos['placeholder']} /></p>;\nrender(<Cartao estilos={{ alt: 'tw:p-2', children: 'cartao tw:flex', placeholder: 'tw:p-4', title: 'tw:font-bold' }} />, document.body);`,
        ['p-2', 'flex', 'p-4', 'font-bold'],
      ],
      [
        'setAttribute com nome não literal',
        `const definir = (alvo: Element, nome: string, valor: string) => { alvo.setAttribute(nome, valor); };\nconst caixa = document.createElement('div');\ndefinir(caixa, 'class', 'tw:size-4');\ndefinir(caixa, 'id', 'x');\ndocument.body.append(caixa);`,
        ['size-4'],
      ],
      [
        'append com marcação e método local error',
        `const $ = (alvo: Element) => ({ append: (html: string) => { alvo.insertAdjacentHTML('beforeend', html); } });\nconst toast = { error: (classe: string) => { document.body.className = classe; } };\ntoast.error('tw:p-2');\n$(document.body).append('<p class="tw:flex">a</p>');`,
        ['p-2', 'flex'],
      ],
      [
        'emoji em templates com tag',
        `const html = (partes: TemplateStringsArray, ...valores: unknown[]) => String.raw({ raw: partes }, ...valores);\ndocument.body.innerHTML = html\`<p class="tw:flex">🚗 \${1}</p>\` + String.raw\`🚗 <b class="tw:p-2">\${2}</b>\`;`,
        ['flex', 'p-2'],
      ],
    ])('aplica no DOM o estilo do plugin: %s', async (_label, source, classes) => {
      const root = repository({ [`${alpha}/entry.tsx`]: `${source}\n` });

      const report = await build(root);

      expect(report.failures).toStrictEqual([]);
      const window = await openPage();
      window.eval(readDist(root, `genius/${alpha}.js`));
      await window.happyDOM.waitUntilComplete();
      const css = window.document.querySelector('style')?.textContent ?? '';
      const applied = [
        ...new Set(
          [...window.document.querySelectorAll('[class]')].flatMap(
            (element) => element.getAttribute('class')?.split(' ') ?? [],
          ),
        ),
      ].filter((name) => name !== 'cartao');
      await window.happyDOM.close();

      expect(applied.toSorted()).toStrictEqual(
        classes.map((name) => `${prefix}:${name}`).toSorted(),
      );
      for (const name of classes) {
        expect(css).toContain(`.${prefix}\\:${name}{`);
      }
    });
  });

  it('recompila quando a folha de estilos base do Tailwind muda', async () => {
    const root = repository({
      [`${alpha}/entry.tsx`]: `document.body.className = 'tw:bg-marca';\n`,
    });
    await build(root);
    expect(readDist(root, `genius/${alpha}.js`)).not.toContain('-color-marca');

    writeFileSync(
      join(root, 'src/ui/styles/index.css'),
      `${project['src/ui/styles/index.css'] ?? ''}@theme { --color-marca: #123456; }\n`,
    );
    const report = await build(root);

    expect(cachedFolders(report.artifacts)).toStrictEqual({ [alpha]: false });
    expect(readDist(root, `genius/${alpha}.js`)).toContain(`--${prefix}-color-marca: #123456`);
  });

  it('exige a folha de estilos base quando há entrypoints', async () => {
    const root = createTemporaryRepository({ [`${alpha}/entry.ts`]: `console.log(1);\n` });

    const report = await build(root);

    expect(failuresOf(report)).toStrictEqual(['src/ui/styles/index.css']);
    expect(report.failures[0]?.message).toContain('Tailwind');
  });

  it('compila um subconjunto pelo filtro e falha quando nada corresponde', async () => {
    const root = graphRepository();

    const subset = await build(root, `./${alpha}/entry.ts`);
    const none = await build(root, 'clients/inexistente');

    expect(subset.artifacts.map(({ plugin }) => plugin)).toStrictEqual([alpha]);
    expect(failuresOf(none)).toStrictEqual(['clients/inexistente']);
    expect(none.failures[0]?.message).toContain('Nenhum entrypoint');
  });

  it('remove do cache entrypoints que deixaram de existir', async () => {
    const root = graphRepository();
    await build(root);

    rmSync(join(root, beta), { force: true, recursive: true });
    await build(root);

    expect(existsSync(join(root, cacheFolder, beta))).toBe(false);
    expect(existsSync(join(root, cacheFolder, alpha, 'record.json'))).toBe(true);
  });

  it('mantém o teto de arquivos abertos com muitos plugins, muitas entradas e concorrência alta', async () => {
    const barrel = (area: string, total: number): Record<string, string> => ({
      ...Object.fromEntries(
        Array.from({ length: total }, (_value, index) => [
          `src/plugins/${area}/item-${String(index)}/index.ts`,
          `export const item${String(index)} = ${String(index)};\n`,
        ]),
      ),
      [`src/plugins/${area}/index.ts`]: Array.from(
        { length: total },
        (_value, index) =>
          `export { item${String(index)} } from '@/plugins/${area}/item-${String(index)}';\n`,
      ).join(''),
    });
    const plugins = Array.from({ length: 8 }, (_value, index) => `exibir-aviso-${String(index)}`);
    const root = repository({
      ...barrel('comum', openFileLimit * 2),
      ...Object.fromEntries(
        plugins.flatMap((plugin) => Object.entries(barrel(plugin, openFileLimit))),
      ),
      ...Object.fromEntries(
        plugins.map((plugin) => [
          `clients/acme/sd/${plugin}/entry.ts`,
          `import { item1 } from '@/plugins/comum';\nimport { item2 } from '@/plugins/${plugin}';\nconsole.log(item1 + item2);\n`,
        ]),
      ),
      ...Object.fromEntries(
        Array.from({ length: openFileLimit * 2 }, (_value, index) => [
          `${cacheFolder}/clients/antigo/sd/plugin-${String(index)}/record.json`,
          '{}',
        ]),
      ),
    });
    const measure = async () => {
      disk.peak = 0;
      disk.reads = [];
      const report = await buildPlugins({ concurrency: plugins.length, root });
      expect(report.failures).toStrictEqual([]);
      return {
        cached: report.artifacts.filter(({ cached }) => cached).length,
        manifest: readDist(root, 'manifest.json'),
        peak: disk.peak,
        sharedReads: disk.reads.filter((path) => path.endsWith('/src/plugins/comum/index.ts')),
      };
    };

    const first = await measure();
    const second = await measure();

    expect([first.cached, second.cached]).toStrictEqual([0, plugins.length]);
    expect(first.peak).toBeLessThanOrEqual(openFileLimit);
    expect(second.peak).toBeLessThanOrEqual(openFileLimit);
    expect(second.sharedReads).toHaveLength(1);
    expect(second.manifest).toBe(first.manifest);
    expect(existsSync(join(root, cacheFolder, 'clients/antigo/sd/plugin-0'))).toBe(false);
  });

  it('registra o conteúdo compilado, e não o validado, quando a entrada muda durante o build', async () => {
    const root = graphRepository();
    const shared = join(root, 'src/core/formatar/index.ts');
    const write = (suffix: string) => {
      writeFileSync(shared, `export const formatar = (texto: string) => texto + '${suffix}';\n`);
    };
    await build(root);

    write('-validado');
    disk.afterRead = (path) => {
      if (path === toPosixPath(shared)) {
        disk.afterRead = undefined;
        write('-compilado');
      }
    };
    await build(root);
    expect(readDist(root, `genius/${alpha}.js`)).toContain('-compilado');

    write('-validado');
    const report = await build(root);

    expect(cachedFolders(report.artifacts)).toStrictEqual({ [alpha]: false, [beta]: true });
    expect(readDist(root, `genius/${alpha}.js`)).toContain('-validado');
  });

  describe('com arquivo alterado durante a compilação', () => {
    const shared = 'src/core/formatar/index.ts';
    const stylesheet = 'src/ui/styles/index.css';
    const formatter = (suffix: string): string =>
      `export const formatar = (texto: string) => texto + '${suffix}';\n`;

    const onRead = (steps: readonly { path: string; run: () => void }[]): void => {
      const pending = [...steps];
      disk.afterRead = (path) => {
        const [step] = pending;
        if (step !== undefined && path.endsWith(`/${step.path}`)) {
          pending.shift();
          step.run();
        }
      };
    };

    const expectDiscarded = (root: string, report: BuildReport, path: string, file: string) => {
      expect(failuresOf(report)).toStrictEqual([path]);
      expect(report.failures[0]?.message).toContain(
        `Arquivo alterado durante a compilação (${file})`,
      );
      expect(report.failures[0]?.message).toContain('Rode o build novamente');
      expect(existsSync(join(root, 'dist'))).toBe(false);
      expect(existsSync(join(root, cacheFolder, alpha, 'record.json'))).toBe(false);
    };

    it('descarta o bundle quando uma entrada muda entre a compilação e o registro', async () => {
      const root = graphRepository();
      writeFileSync(join(root, shared), formatter('-antigo'));
      onRead([
        {
          path: stylesheet,
          run: () => {
            writeFileSync(join(root, shared), formatter('-novo'));
          },
        },
      ]);

      const report = await build(root, alpha);
      const next = await build(root, alpha);

      expect(cachedFolders(next.artifacts)).toStrictEqual({ [alpha]: false });
      expect(readDist(root, `genius/${alpha}.js`)).toContain('-novo');
      expect(failuresOf(report)).toStrictEqual([`${alpha}/entry.ts`]);
    });

    it.each([
      ['alterada enquanto o esbuild lê', '-novo'],
      ['alterada e revertida', '-antigo'],
    ])('descarta o bundle com entrada %s', async (_label, final) => {
      const root = graphRepository();
      writeFileSync(join(root, shared), formatter('-antigo'));
      onRead([
        {
          path: shared,
          run: () => {
            writeFileSync(join(root, shared), formatter('-novo'));
          },
        },
        {
          path: stylesheet,
          run: () => {
            writeFileSync(join(root, shared), formatter(final));
          },
        },
      ]);

      expectDiscarded(root, await build(root, alpha), `${alpha}/entry.ts`, shared);

      const next = await build(root, alpha);
      const reused = await build(root, alpha);

      expect(readDist(root, `genius/${alpha}.js`)).toContain(final);
      expect(cachedFolders(next.artifacts)).toStrictEqual({ [alpha]: false });
      expect(cachedFolders(reused.artifacts)).toStrictEqual({ [alpha]: true });
    });

    it('descarta o bundle quando a folha de estilos muda depois de lida pelo Tailwind', async () => {
      const root = repository({
        [`${alpha}/entry.ts`]: `document.body.className = 'tw:bg-marca';\n`,
      });
      onRead([
        { path: stylesheet, run: () => undefined },
        {
          path: stylesheet,
          run: () => {
            writeFileSync(
              join(root, stylesheet),
              `${project[stylesheet] ?? ''}@theme { --color-marca: #123456; }\n`,
            );
          },
        },
      ]);

      expectDiscarded(root, await build(root), `${alpha}/entry.ts`, stylesheet);

      await build(root);
      expect(readDist(root, `genius/${alpha}.js`)).toContain(`--${prefix}-color-marca: #123456`);
    });

    it.each([
      [
        'link',
        (root: string): string => {
          const link = join(createTemporaryRepository({}), 'raiz');
          symlinkSync(root, link, 'junction');
          return link;
        },
      ],
      [
        'letra de unidade minúscula',
        (root: string): string => root.replace(/^[A-Z]:/, (drive) => drive.toLowerCase()),
      ],
    ])('reaproveita o cache e detecta mudança com raiz por %s', async (_label, aliasOf) => {
      const root = aliasOf(
        repository({
          [`${alpha}/entry.tsx`]: `import { render } from 'preact';\nimport { formatar } from '@/core/formatar';\nrender(<p className="tw:flex">{formatar('oi')}</p>, document.body);\n`,
          [shared]: formatter('-antigo'),
        }),
      );
      const readInputs = () =>
        z
          .object({ inputs: z.record(z.string(), z.string()) })
          .parse(JSON.parse(readFileSync(join(root, cacheFolder, alpha, 'record.json'), 'utf8')))
          .inputs;

      const first = await build(root);
      const inputs = readInputs();
      const second = await build(root);

      expect(first.failures).toStrictEqual([]);
      expect(Object.values(inputs)).not.toContain('');
      for (const name of [shared, stylesheet, '/preact/', '/tailwindcss/']) {
        expect(Object.keys(inputs).some((path) => path.includes(name))).toBe(true);
      }
      expect(cachedFolders(second.artifacts)).toStrictEqual({ [alpha]: true });

      for (const changed of [shared, stylesheet]) {
        const content = readFileSync(join(root, changed), 'utf8');
        writeFileSync(join(root, shared), formatter(`-antes-de-${String(changed.length)}`));
        onRead([
          { path: stylesheet, run: () => undefined },
          {
            path: stylesheet,
            run: () => {
              writeFileSync(join(root, changed), `${content}\n`);
            },
          },
        ]);

        const report = await build(root);

        expect(failuresOf(report)).toStrictEqual([`${alpha}/entry.tsx`]);
        expect(report.failures[0]?.message).toContain(`(${changed})`);
        expect(existsSync(join(root, 'dist'))).toBe(false);
        expect(cachedFolders((await build(root)).artifacts)).toStrictEqual({ [alpha]: false });
      }
    });

    it('descarta tudo quando a configuração muda e é revertida', async () => {
      const root = graphRepository();
      const original = project['tsconfig.json'] ?? '';
      const redirected = original.replace(
        '"@/core": ["./src/core"]',
        '"@/core": ["./src/core/outro"]',
      );
      expect(redirected).not.toBe(original);
      mkdirSync(join(root, 'src/core/outro'));
      writeFileSync(join(root, 'src/core/outro/index.ts'), formatter('-desviado'));
      onRead([
        {
          path: 'tsconfig.json',
          run: () => {
            writeFileSync(join(root, 'tsconfig.json'), redirected);
          },
        },
        {
          path: stylesheet,
          run: () => {
            writeFileSync(join(root, 'tsconfig.json'), original);
          },
        },
      ]);

      const report = await build(root, alpha);
      const next = await build(root, alpha);

      expect(cachedFolders(next.artifacts)).toStrictEqual({ [alpha]: false });
      expect(readDist(root, `genius/${alpha}.js`)).not.toContain('-desviado');
      expect(failuresOf(report)).toStrictEqual(['tsconfig.json']);
      expect(report.failures[0]?.message).toContain('Arquivo alterado durante a compilação');
    });

    it('preserva os plugins não afetados e termina mesmo que o arquivo mude a cada leitura', async () => {
      const root = graphRepository();
      let version = 0;
      disk.afterRead = (path) => {
        if (path.endsWith(`/${shared}`)) {
          version += 1;
          writeFileSync(join(root, shared), formatter(`-${String(version)}`));
        }
      };

      expectDiscarded(root, await build(root), `${alpha}/entry.ts`, shared);
      expect(version).toBe(2);
      disk.afterRead = undefined;

      const next = await build(root);
      expect(cachedFolders(next.artifacts)).toStrictEqual({ [alpha]: false, [beta]: true });
    });
  });

  it('concentra o acesso assíncrono a arquivos no módulo que aplica o teto', () => {
    const folder = join(process.cwd(), 'tools/build');
    const direct = readdirSync(folder, { recursive: true })
      .map((name) => toPosixPath(String(name)))
      .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
      .filter((name) => readFileSync(join(folder, name), 'utf8').includes('fs/promises'));

    expect(direct).toStrictEqual(['files/index.ts']);
  });
});
