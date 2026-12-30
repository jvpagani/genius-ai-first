import { describe, expect, it } from 'vitest';

import { scopeBundle } from '@/tools/build/scoped-bundle';

const names = {
  classes: new Set([
    'tw:[&>svg]:size-6',
    "tw:content-['→']",
    'tw:flex',
    'tw:group',
    'tw:group/menu',
    'tw:md:p-8',
    'tw:p-[var(--tw-spacing)]',
    'tw:p-2',
  ]),
  properties: new Set(['--tw-spacing']),
};

const scope = (code: string): string => scopeBundle(code, names, 'X');

describe('scopeBundle', () => {
  it.each([
    ['className com classe do canal', `a.className="cartao tw:p-2"`],
    ['objeto com chave de texto', `var m={title:"tw:p-2",children:"k tw:flex",alt:"tw:flex"}`],
    ['nome de atributo não literal', `a.setAttribute(n,"tw:p-2")`],
    ['append com marcação', `$("body").append('<p class="tw:flex">a</p>')`],
    ['método local chamado error', `t.error("tw:flex")`],
    ['parâmetro sem destino conhecido', `q("cartao tw:flex")`],
    ['variantes e valores arbitrários', `q("tw:md:p-8 tw:[&>svg]:size-6")`],
    [
      'marcação condicional aninhada',
      '`<div class="tw:p-2">${b?`<b class="tw:flex">x</b>`:""}</div>`',
    ],
    ['ícone constante', `var i='<svg class="tw:p-2"></svg>';a.innerHTML="<b>"+i+"</b>"`],
    ['função que devolve marcação', '`<p>${(t=>`<b class="tw:flex">${t}</b>`)(1)}</p>`'],
    ['concatenação', `a.innerHTML='<p class="'+b+' tw:p-2">'+(c?'<i class="tw:flex">':"")+"</p>"`],
    ['acumulado com +=', `h+='<li class="tw:p-2">';h+=' tw:flex">x</li>'`],
    ['lista separada por vírgula', `"tw:p-2,tw:flex".split(",")`],
    ['JSON em string', `JSON.parse('{"a":"tw:flex"}')`],
    ['classe seguida de interpolação', '`tw:flex${b?" tw:p-2":""}`'],
    ['seletor de atributo', `d.querySelector('[class~="tw:p-2"]')`],
    ['String.raw', 'String.raw`k tw:p-2 ${b}`'],
    ['String.raw com emoji antes da classe', 'String.raw`🚗🚗 tw:p-2 ${b}`'],
    ['template com tag e emoji', 'h`<p title="🚗" class="tw:flex">🚗</p>`'],
    ['código aninhado com escape duplo', String.raw`q("a\\ntw:flex")`],
    ['grupo nomeado', `q("tw:group/menu tw:group")`],
  ])('renomeia toda classe com regra gerada: %s', (_label, code) => {
    const scoped = scope(code);

    expect(scoped).toBe(code.replaceAll('tw:', 'X:'));
    expect(scoped).not.toBe(code);
  });

  it.each([
    [
      'variável dentro do nome da classe é preservada',
      `q("tw:p-[var(--tw-spacing)]")`,
      `q("X:p-[var(--tw-spacing)]")`,
    ],
    [
      'conteúdo escapado',
      String.raw`q("tw:content-['\u2192']")`,
      String.raw`q("X:content-['\u2192']")`,
    ],
    [
      'escape no próprio prefixo',
      String.raw`q("tw:flex\n\x74w:p-\x32")`,
      String.raw`q("X:flex\nX:p-\x32")`,
    ],
    ['seletor', String.raw`d.querySelector(".tw\\:p-2")`, String.raw`d.querySelector(".X\\:p-2")`],
    [
      'seletor com escape hexadecimal',
      String.raw`d.querySelector(".tw\\3a p-2")`,
      String.raw`d.querySelector(".X\\3a p-2")`,
    ],
    [
      'variável em estilo inline',
      `a.style.width="calc(var(--tw-spacing) * 2)"`,
      `a.style.width="calc(var(--X-spacing) * 2)"`,
    ],
    [
      'folha de estilos escrita à mão',
      String.raw`s.textContent=".tw\\:p-2{margin:var(--tw-spacing)}"`,
      String.raw`s.textContent=".X\\:p-2{margin:var(--X-spacing)}"`,
    ],
  ])('acompanha escapes, seletores e variáveis: %s', (_label, code, expected) => {
    expect(scope(code)).toBe(expected);
  });

  it.each([
    `q("network:flex btw:p-2 tw:inexistente tw:flexivel bloco--tw-x")`,
    `q("--tw-inexistente")`,
    'q(String.raw`🚗 ${b}`)',
  ])('não altera nomes sem regra gerada: %s', (code) => {
    expect(scope(code)).toBe(code);
  });

  it.each([
    `q("tw:p-"+n)`,
    `q((b?"tw:text":"tw:bg")+"-red")`,
    'q(`tw:${n}`)',
    'q(`tw:p-2/${n}`)',
    'q(`${b?"tw:bg":""}-red`)',
    `c.startsWith("tw:")`,
    `/^tw:/.test(c)`,
    String.raw`d.querySelector(".tw\\:p-"+n)`,
    '`var(--tw-color-${n})`',
    `d.querySelector('[class*="tw:p-"]')`,
  ])('falha de forma dura com nome incompleto: %s', (code) => {
    expect(() => scope(code)).toThrow('VIS-07');
  });
});
