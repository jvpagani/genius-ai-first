import { describe, expect, it } from 'vitest';

import { scopeStyles } from '@/tools/build/scoped-styles';

const scope = (css: string) => scopeStyles(css, 'tw-x');

describe('scopeStyles', () => {
  it('renomeia classes, variáveis, camadas, animações e @property', () => {
    const { classes, css, properties } = scope(
      String.raw`@layer theme,utilities;@layer theme{:root,:host{--tw-spacing: .25rem;--tw-animate-spin: spin 1s linear infinite}}@layer utilities{@media(width>=48rem){.tw\:md\:p-8{padding:calc(var(--tw-spacing) * 8)!important}}.tw\:animate-spin{animation:var(--tw-animate-spin)!important}.tw\:animate-\[spin_1s\]{animation:spin 1s!important}}@property --tw-shadow{syntax: "*"; inherits: false}@keyframes spin{to{transform:rotate(360deg)}}`,
    );

    expect(css).toBe(
      String.raw`@layer tw-x-theme,tw-x-utilities;@layer tw-x-theme{:root,:host{--tw-x-spacing: .25rem;--tw-x-animate-spin: tw-x-spin 1s linear infinite}}@layer tw-x-utilities{@media(width>=48rem){.tw-x\:md\:p-8{padding:calc(var(--tw-x-spacing) * 8)!important}}.tw-x\:animate-spin{animation:var(--tw-x-animate-spin)!important}.tw-x\:animate-\[spin_1s\]{animation:tw-x-spin 1s!important}}@property --tw-x-shadow{syntax: "*"; inherits: false}@keyframes tw-x-spin{to{transform:rotate(360deg)}}`,
    );
    expect([...classes]).toStrictEqual(['tw:md:p-8', 'tw:animate-spin', 'tw:animate-[spin_1s]']);
    expect([...properties].toSorted()).toStrictEqual([
      '--tw-animate-spin',
      '--tw-shadow',
      '--tw-spacing',
    ]);
  });

  it('preserva textos, o resto do nome da classe e variáveis do canal', () => {
    const { css } = scope(
      String.raw`.tw\:p-\[var\(--tw-spacing\)\]{--tw-content: "--tw-a .tw\:b; }";color:var(--cor-canal);padding:var(--tw-spacing)}.tw\:\[\&_\.tw\\\:foo\]\:p-2 .tw\:foo{animation-name:do-canal}`,
    );

    expect(css).toBe(
      String.raw`.tw-x\:p-\[var\(--tw-spacing\)\]{--tw-x-content: "--tw-a .tw\:b; }";color:var(--cor-canal);padding:var(--tw-x-spacing)}.tw-x\:\[\&_\.tw\\\:foo\]\:p-2 .tw-x\:foo{animation-name:do-canal}`,
    );
  });

  it.each([
    ['seletor sem classe do plugin', 'p{color:red}'],
    ['lista com seletor global', String.raw`.tw\:a,p{color:red}`],
    ['fonte global', '@font-face{font-family:x}'],
    ['@property sem prefixo', '@property --cor{syntax:"*"}'],
    ['classe em seletor de atributo', `.tw\\:a [class~="tw:b"]{color:red}`],
    ['animação citada em variável', String.raw`@keyframes ir{to{top:0}}.tw\:a{--x:ir 1s}`],
  ])('falha de forma dura diante de regra não isolável (%s)', (_label, css) => {
    expect(() => scope(css)).toThrow();
  });
});
