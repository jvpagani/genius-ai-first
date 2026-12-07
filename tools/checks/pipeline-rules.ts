export interface PipelineRule {
  readonly fix: string;
  readonly id: string;
}

export const code1: PipelineRule = {
  fix: "ordene sem mudar o comportamento. Onde a ordem pode importar (valor com efeito, objeto, classe, enum, Set, Map, props de JSX, import que executa módulo, `case` que não é literal distinto), o `pnpm fix` não reordena e a ordem é feita à mão: valor com efeito (chamada, `new`, `await`, leitura de propriedade ou de global) sai antes para uma constante, na ordem em que executava, e a lista passa a usar a constante; em estilo, fica só a propriedade que vencia a cascata (`{ marginTop: x, margin: 0 }` vale `{ margin: 0 }`). Se a própria ordem é o comportamento (iteração, cascata, ordem de execução dos módulos), a exceção pede ok do humano.",
  id: "CODE-1",
};

export const code2: PipelineRule = {
  fix: "apague o comentário e leve o que precisa durar para nomes, tipos, testes ou a pipeline. Só passam `/// <reference>`, `@ts-expect-error` com motivo e diretivas do ESLint que ligam ou desligam regras (`eslint-disable…`, `eslint-enable`, `/* eslint regra: … */`); `global`, `globals` e `exported` não servem em módulo e são recusados.",
  id: "CODE-2",
};

export const code3: PipelineRule = {
  fix: "importe pelo alias do campo `imports` do package.json (`#core`, `#ui/…`, `#tools/…`), com a extensão do arquivo.",
  id: "CODE-3",
};

export const code4: PipelineRule = {
  fix: "corrija o tipo sem `any`; dado de fora sem tipo conhecido entra como `unknown` e é validado.",
  id: "CODE-4",
};

export const code5: PipelineRule = {
  fix: "renomeie em inglês, ASCII, minúsculas e kebab-case (`hide-banner-home`, `entry.test.ts`); pasta de script em ação-elemento-local, com três partes ou mais. Nome imposto por ferramenta entra na lista de `tools/checks/names-config.ts` só com ok do humano.",
  id: "CODE-5",
};

export const commitMessage: PipelineRule = {
  fix: "escreva o cabeçalho como `tipo(escopo): descrição` ou `tipo: descrição`, com tipo `chore`, `docs`, `feat`, `fix`, `refactor` ou `test`. Sem cliente tocado, o escopo é opcional e em kebab-case. Commit que toca `clients/<slug>` leva no escopo exatamente esses slugs, de clientes existentes, separados por vírgula (`feat(acme,beta): …`). Corpo e rodapé são livres. Commit já feito (recusado no push): reescreva a mensagem antes do push. No último, `git commit --amend` só da mensagem (sem arquivo no índice) aceita escopo com vários clientes existentes; se o hook recusar, refaça o commit com `git reset --soft HEAD~1` e depois `git commit`. Nos anteriores, `git rebase -i` (reword).",
  id: "Formato de commit",
};

export const pipelineCeiling: PipelineRule = {
  fix: "corte antes de acrescentar: apague ou simplifique o que não passa na admissão de texto de `pipeline/when/repair.md`, até o arquivo caber no teto.",
  id: "Teto da pipeline",
};

export const plat2: PipelineRule = {
  fix: "tire o termo e reescreva do zero: o legado não é fonte de código, estrutura, convenção nem fato. Os termos ficam só na lista de `tools/checks/legacy-terms-config.ts`, onde entra termo novo do legado.",
  id: "PLAT-2",
};

export const secrets: PipelineRule = {
  fix: "tire o segredo do arquivo: segredo nunca entra no repositório (lei do `CLAUDE.md`). Se ele já saiu da máquina, revogue-o. Falso positivo não se suprime nem se ignora sem ok do humano.",
  id: "Segredo",
};

export const struct1: PipelineRule = {
  fix: "mova a entrada para o lugar dela ou apague-a: `src/<área>` (core, ui, platform, features), `clients/<cliente>/client.ts`, `clients/<cliente>/<script>/` com `entry.ts` ou `entry.tsx` e `script.ts`, `fixtures/<cliente>/<página>/` de cliente existente, `docs/`. Área, entrada de raiz ou tipo de arquivo novo é decisão do humano, registrada em `tools/checks/structure-config.ts`.",
  id: "STRUCT-1",
};

export const struct2: PipelineRule = {
  fix: "importe só na direção permitida: `core` não importa nada interno; `ui` e `platform` usam `core`; `features` usa `core`, `ui` e `platform`; script usa `src`, a própria pasta e o `client.ts` do próprio cliente; `tools` usa `src`. O que outro script também precisa vai para `features` (CODE-6). `script.ts` e `client.ts` importam de `tools` só com `import type`.",
  id: "STRUCT-2",
};

export const struct3: PipelineRule = {
  fix: "de fora da área, importe só `#core`, `#ui`, `#platform` ou `#features`; o que falta exportar entra no `index.ts` da área.",
  id: "STRUCT-3",
};

export const struct4: PipelineRule = {
  fix: "siga o contrato de `tools/meta/contract.ts`. Plataforma ou produto novo é uma linha acrescentada à lista única (`tools/meta/platforms.ts`, `tools/meta/products.ts`), junto com a demanda que o usa. Slug de cliente parecido com outro: confirme que não é o mesmo cliente e escolha um slug bem diferente.",
  id: "STRUCT-4",
};

export function explain(rule: PipelineRule, message: string): string {
  return `${rule.id}: ${message} Como corrigir: ${rule.fix}`;
}
