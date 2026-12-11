import { describe, expect, it } from 'vitest';

import { validateStructure } from '@/tools/structure';

const pluginFolder = 'clients/grupo-toriba/sd/ocultar-cpf-formulario-novos';

const validTree = [
  'AGENTS.md',
  'package.json',
  'eslint.config.ts',
  'tsconfig.browser.json',
  '.claude/agents/revisor.md',
  'docs/decisoes/README.md',
  'ia/regras/base.md',
  'src/core/index.ts',
  'src/core/dom/wait-element/index.ts',
  'src/core/dom/wait-element/index.test.ts',
  'src/ui/index.test.tsx',
  'src/ui/index.ts',
  'src/ui/styles/index.css',
  'src/plugins/carrossel-marcas/index.ts',
  'src/plugins/carrossel-marcas/slides/index.tsx',
  'src/plugins/carrossel-marcas/slides/index.test.tsx',
  'clients/grupo-toriba/client.ts',
  `${pluginFolder}/plugin.ts`,
  `${pluginFolder}/entry.ts`,
  `${pluginFolder}/entry.test.ts`,
  `${pluginFolder}/mascarar-cpf/index.ts`,
  `${pluginFolder}/mascarar-cpf/index.test.ts`,
  `${pluginFolder}/mascarar-cpf/validar-digito/index.ts`,
  'globals/produtos/ws/exibir-selo-rodape/plugin.ts',
  'globals/produtos/ws/exibir-selo-rodape/entry.tsx',
  'globals/produtos/ws/exibir-selo-rodape/entry.test.tsx',
  'globals/produtos/ws/exibir-selo-rodape/montar-selo/index.tsx',
  'globals/marcas/fiat/exibir-selo-rodape/plugin.ts',
  'globals/marcas/fiat/exibir-selo-rodape/entry.ts',
  'fixtures/grupo-toriba/pagina-inicial/index.html',
  'tools/cli/index.ts',
  'tools/cli/index.test.ts',
  'tools/cli/validate/index.ts',
  'tools/metadata/index.ts',
  'tools/metadata/client-schema/index.ts',
  'tools/metadata/client-schema/index.test.ts',
];

const messagesFor = (files: string[]): string[] =>
  validateStructure(files).map(({ message, path }) => `${path} → ${message}`);

describe('validateStructure', () => {
  it('aceita a estrutura alvo do repositório', () => {
    expect(validateStructure(validTree)).toStrictEqual([]);
  });

  it.each([
    ['rascunho.ts', 'Arquivo solto na raiz'],
    ['scripts/build.ts', 'não pertence a nenhuma área'],
    ['tools/build.js', 'deve ser TypeScript'],
    ['tools/run.ts', 'fora do padrão de unidade'],
    ['tools/cli/validate.ts', 'fora do padrão de unidade'],
    ['tools/cli/validate/helpers.ts', 'fora do padrão de unidade'],
    ['tools/cli/validate/index.test.tsx', 'fora do padrão de unidade'],
    ['tools/cli/README.md', 'fora do padrão de unidade'],
    ['src/core/dom/wait-element.ts', 'fora do padrão de unidade'],
    ['src/core/dom/wait-element/wait-element.test.ts', 'fora do padrão de unidade'],
    ['src/ui/botao/estilo.css', 'fora do padrão de unidade'],
    ['src/core/estilos/index.css', 'fora do padrão de unidade'],
    ['src/plugins/carrossel-marcas/estilos/index.css', 'fora do padrão de unidade'],
    [`${pluginFolder}/mascarar-cpf/index.css`, 'fora do padrão de unidade'],
    ['tools/build/styles/index.css', 'fora do padrão de unidade'],
    ['src/plugins/carrossel-marcas/utils.ts', 'fora do padrão de unidade'],
    ['src/helpers.ts', 'src/core, src/autodromo'],
    ['src/shared/x.ts', 'src/core, src/autodromo'],
    ['src/plugins/solto.ts', 'src/plugins/<nome>/'],
    ['src/core/MeuModulo.ts', 'fora de kebab-case'],
    ['src/core/Pasta/x.ts', 'Pasta "Pasta"'],
    ['clients/aribé/client.ts', 'Pasta "aribé"'],
    ['clients/grupo-toriba/notas.md', 'Em clients/ só existem'],
    ['clients/grupo-toriba/sd/solto.ts', 'Em clients/ só existem'],
    [
      'clients/grupo-toriba/wps/ocultar-cpf-formulario-novos/entry.ts',
      'Produto "wps" fora do catálogo',
    ],
    ['clients/grupo-toriba/sd/form-cpf/entry.ts', 'fora do padrão <verbo-infinitivo>'],
    [`${pluginFolder}/helpers.ts`, 'Na raiz da pasta do plugin só ficam'],
    [`${pluginFolder}/README.md`, 'Na raiz da pasta do plugin só ficam'],
    [`${pluginFolder}/index.ts`, 'Na raiz da pasta do plugin só ficam'],
    [`${pluginFolder}/mascarar-cpf/helpers.ts`, 'fora do padrão de unidade'],
    [`${pluginFolder}/mascarar-cpf/plugin.ts`, 'fora do padrão de unidade'],
    [`${pluginFolder}/mascarar-cpf/entry.ts`, 'fora do padrão de unidade'],
    ['globals/marcas/fiat/exibir-selo-rodape/estilo.ts', 'Na raiz da pasta do plugin só ficam'],
    ['globals/marcas/fiat/exibir-selo-rodape/montar-selo/estilo.ts', 'fora do padrão de unidade'],
    ['globals/geral/qualquer/exibir-selo-rodape/entry.ts', 'Em globals/ só existem'],
    [
      'globals/produtos/workspace/exibir-selo-rodape/entry.ts',
      'Produto "workspace" fora do catálogo',
    ],
    ['fixtures/pagina.html', 'fixtures/<cliente>/<pagina>/'],
  ])('bloqueia %s', (file, expected) => {
    expect(messagesFor([...validTree, file]).join('\n')).toContain(expected);
  });

  it('exige client.ts em cada cliente', () => {
    const files = validTree.filter((file) => file !== 'clients/grupo-toriba/client.ts');

    expect(messagesFor(files)).toStrictEqual([
      'clients/grupo-toriba → Cliente sem client.ts canônico (EST-04).',
    ]);
  });

  it('exige plugin.ts e exatamente um entrypoint por pasta de plugin', () => {
    const withoutMetadata = validTree.filter((file) => file !== `${pluginFolder}/plugin.ts`);
    const twoEntries = [...validTree, `${pluginFolder}/entry.tsx`];
    const noEntry = validTree.filter((file) => file !== `${pluginFolder}/entry.ts`);

    expect(messagesFor(withoutMetadata)).toStrictEqual([
      `${pluginFolder} → Pasta de plugin sem plugin.ts (EST-04).`,
    ]);
    expect(messagesFor(twoEntries)).toStrictEqual([
      `${pluginFolder} → Pasta de plugin precisa de exatamente um entry.ts ou entry.tsx (EST-01).`,
    ]);
    expect(messagesFor(noEntry)).toHaveLength(1);
  });

  it('exige uma única implementação index.ts(x) em cada pasta de unidade com teste', () => {
    expect(messagesFor([...validTree, 'src/core/dom/sem-codigo/index.test.ts'])).toStrictEqual([
      'src/core/dom/sem-codigo → Teste sem implementação: a unidade precisa de index.ts(x) ao lado do teste (EST-07).',
    ]);
    expect(messagesFor([...validTree, 'tools/orfa/index.test.ts'])).toStrictEqual([
      'tools/orfa → Teste sem implementação: a unidade precisa de index.ts(x) ao lado do teste (EST-07).',
    ]);
    expect(messagesFor([...validTree, 'src/core/dom/wait-element/index.tsx'])).toStrictEqual([
      'src/core/dom/wait-element → A unidade precisa de um único index.ts ou index.tsx (EST-07).',
    ]);
    expect(messagesFor([...validTree, `${pluginFolder}/sem-codigo/index.test.ts`])).toStrictEqual([
      `${pluginFolder}/sem-codigo → Teste sem implementação: a unidade precisa de index.ts(x) ao lado do teste (EST-07).`,
    ]);
  });

  it('identifica a pasta de plugin mesmo quando ela só tem subpastas de unidade', () => {
    const folder = 'clients/grupo-toriba/sd/exibir-preco-card';

    expect(messagesFor([...validTree, `${folder}/formatar-preco/index.ts`])).toStrictEqual([
      `${folder} → Pasta de plugin sem plugin.ts (EST-04).`,
      `${folder} → Pasta de plugin precisa de exatamente um entry.ts ou entry.tsx (EST-01).`,
    ]);
  });
});
