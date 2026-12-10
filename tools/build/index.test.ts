import { existsSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it } from 'vitest';

import { toPosixPath } from '@/tools/architecture/areas';
import { buildPlugins, type BuildReport } from '@/tools/build';
import { cacheFolder } from '@/tools/build/cache';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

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
    expect(code).toContain('.tw\\\\:p-4{padding:calc(var(--tw-spacing) * 4)!important}');
    expect(code).toContain('.tw\\\\:hover\\\\:bg-red-500:hover');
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
      'tw:flex tw:p-4 tw:hover:bg-red-500',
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

    expect(css).toContain(String.raw`.tw\:before\:content-\[\'\2192\'\]:before{`);
    expect(css).toMatch(/--tw-content:\s*"\\2192"\s*!important/);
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
    expect(classes).toBe(String.raw`tw:before:content-['hello\_world'] tw:flex`);
    expect(css).toContain(String.raw`.tw\:before\:content-\[\'hello\\_world\'\]:before{`);
    expect(css).toMatch(/--tw-content:\s*"hello_world"\s*!important/);
    expect(css).not.toContain('hello world');
    expect(css).toContain('.tw\\:flex{');
  });

  it.each([
    [
      'innerHTML',
      `document.body.innerHTML = '<div class="tw:flex tw:p-2"><span class="tw:font-bold">oi</span></div>';`,
      ['.tw\\:flex{', '.tw\\:p-2{', '.tw\\:font-bold{'],
    ],
    [
      'insertAdjacentHTML com template',
      'const n = document.title.length;\ndocument.body.insertAdjacentHTML("beforeend", `<p class="tw:text-sm tw:mt-4">${String(n)}</p>`);',
      ['.tw\\:text-sm{', '.tw\\:mt-4{'],
    ],
    [
      'dangerouslySetInnerHTML do Preact',
      "import { render } from 'preact';\nrender(<div dangerouslySetInnerHTML={{ __html: '<svg class=\"tw:size-4\"></svg>' }} />, document.body);",
      ['.tw\\:size-4{'],
    ],
  ])(
    'gera as regras de classes em marcação dentro de strings (%s)',
    async (_label, source, rules) => {
      const root = repository({ [`${alpha}/entry.tsx`]: `${source}\n` });

      const report = await build(root);

      expect(report.failures).toStrictEqual([]);
      const css = await injectedCss(readDist(root, `genius/${alpha}.js`));
      for (const rule of rules) {
        expect(css).toContain(rule);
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

  it('recompila quando a folha de estilos base do Tailwind muda', async () => {
    const root = repository({
      [`${alpha}/entry.tsx`]: `document.body.className = 'tw:bg-marca';\n`,
    });
    await build(root);
    expect(readDist(root, `genius/${alpha}.js`)).not.toContain('--tw-color-marca');

    writeFileSync(
      join(root, 'src/ui/styles/index.css'),
      `${project['src/ui/styles/index.css'] ?? ''}@theme { --color-marca: #123456; }\n`,
    );
    const report = await build(root);

    expect(cachedFolders(report.artifacts)).toStrictEqual({ [alpha]: false });
    expect(readDist(root, `genius/${alpha}.js`)).toContain('--tw-color-marca: #123456');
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
});
