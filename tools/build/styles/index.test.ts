import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  compileStyles,
  extractCandidates,
  injectStyles,
  stylesheetPath,
} from '@/tools/build/styles';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

const stylesheet = readFileSync(join(process.cwd(), stylesheetPath), 'utf8');

describe('extractCandidates', () => {
  it('extrai apenas classes com prefixo tw:, incluindo variantes e valores arbitrários', () => {
    const code = `a.className="tw:flex tw:md:grid-cols-[1fr_auto] flex",b=\`tw:content-['x'] tw:hover:bg-red-500\`,c='tw:p-4';`;

    expect(extractCandidates(code)).toStrictEqual([
      "tw:content-['x']",
      'tw:flex',
      'tw:hover:bg-red-500',
      'tw:md:grid-cols-[1fr_auto]',
      'tw:p-4',
    ]);
  });

  it('usa o valor das strings em tempo de execução, com escapes resolvidos', () => {
    const code = String.raw`a="tw:before:content-['\u2192'] tw:after:content-['\u{1F697}']\ntw:p-\x34";b='tw:content-[\'x\']';c="tw:m-1\\tw:m-2";`;

    expect(extractCandidates(code)).toStrictEqual([
      "tw:after:content-['🚗']",
      "tw:before:content-['→']",
      "tw:content-['x']",
      String.raw`tw:m-1\tw:m-2`,
      'tw:p-4',
    ]);
  });

  it('preserva barra invertida literal em strings', () => {
    const code = String.raw`x="tw:before:content-['hello\\_world'] tw:flex";`;

    expect(extractCandidates(code)).toStrictEqual([
      String.raw`tw:before:content-['hello\_world']`,
      'tw:flex',
    ]);
  });

  it('usa o valor raw em templates String.raw e raw e cozido em outras tags', () => {
    const tick = '`';
    const raw = `x=String.raw${tick}${String.raw`tw:before:content-['hello\_world'] tw:flex`}${tick};`;
    const tagged = `x=tag${tick}${String.raw`tw:content-['a\_b']`}${tick};`;

    expect(extractCandidates(raw)).toStrictEqual([
      String.raw`tw:before:content-['hello\_world']`,
      'tw:flex',
    ]);
    expect(extractCandidates(tagged)).toStrictEqual([
      String.raw`tw:content-['a\_b']`,
      "tw:content-['a_b']",
    ]);
  });

  it('falha de forma dura quando o bundle não pode ser analisado', () => {
    expect(() => extractCandidates('x = "tw:flex')).toThrow();
  });

  it('extrai classes de atributos em marcação HTML dentro de strings e templates', () => {
    const tick = '`';
    const code = [
      `a.innerHTML='<div class="tw:flex tw:p-2"><span class="tw:font-bold">oi</span></div>';`,
      `a.insertAdjacentHTML("beforeend",${tick}<p class="tw:text-sm tw:mt-4">\${n}</p>${tick});`,
      `b={__html:'<svg class="tw:size-4"></svg>'};`,
      `c="<i class='tw:content-[\\"x\\"] tw:[&>svg]:size-6'></i>";`,
    ].join('');

    expect(extractCandidates(code)).toEqual(
      expect.arrayContaining([
        'tw:flex',
        'tw:p-2',
        'tw:font-bold',
        'tw:text-sm',
        'tw:mt-4',
        'tw:size-4',
        'tw:content-["x"]',
        'tw:[&>svg]:size-6',
      ]),
    );
  });

  it('falha de forma dura quando a classe tw: está incompleta ou é montada dinamicamente', () => {
    expect(() => extractCandidates('x=`<p class="tw:w-[${largura}px]">`;')).toThrow(
      'montada dinamicamente',
    );
  });

  it('ignora tw: no meio de outras palavras', () => {
    expect(extractCandidates('var x="network:flex";')).toStrictEqual([]);
  });
});

describe('compileStyles', () => {
  it('gera somente as utilitárias usadas, com prefixo, !important e sem preflight', async () => {
    const root = createTemporaryRepository({ [stylesheetPath]: stylesheet });

    const styles = await compileStyles(root, 'x="tw:flex flex tw:p-4"');

    expect(styles.css).toContain('.tw\\:flex{display:flex!important}');
    expect(styles.css).toContain('.tw\\:p-4{');
    expect(styles.css).not.toMatch(/[{}]\.flex\{/);
    expect(styles.css).not.toContain('box-sizing');
    expect(styles.dependencies.some((path) => path.endsWith(stylesheetPath))).toBe(true);
    expect(styles.dependencies.some((path) => path.endsWith('tailwindcss/theme.css'))).toBe(true);
  });

  it('não gera CSS quando nenhuma utilitária é usada', async () => {
    const root = createTemporaryRepository({ [stylesheetPath]: stylesheet });

    expect((await compileStyles(root, 'console.log(1)')).css).toBe('');
  });

  it('recusa plugins JS do Tailwind', async () => {
    const root = createTemporaryRepository({
      [stylesheetPath]: `${stylesheet}@plugin './plugin.js';\n`,
    });

    await expect(compileStyles(root, 'x="tw:flex"')).rejects.toThrow('não são suportados');
  });
});

describe('injectStyles', () => {
  it('mantém o código intacto quando não há CSS', async () => {
    expect(await injectStyles('genius-style:x', '', 'console.log(1);')).toBe('console.log(1);');
  });

  it('prefixa um injetor idempotente identificado pelo plugin', async () => {
    const code = await injectStyles('genius-style:x', '.a{color:red}', 'console.log(1);');

    expect(code).toContain('"genius-style:x"');
    expect(code).toContain('getElementById');
    expect(code.endsWith('console.log(1);')).toBe(true);
  });
});
