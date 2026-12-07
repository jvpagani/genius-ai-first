# Genius v2

Scripts, estilos e arquivos que o Genius, o suporte front-end da AutoForce, injeta nos canais (sites) dos clientes. Todo o conteúdo é criado por IA no Claude Code, conduzida por uma pipeline de agentes.

## Estado
Em construção. Já existem instalação, checagens e testes; build e publicação ainda não.

## Requisitos
- Node 24 (`.node-version`).
- pnpm 11.10.0 (campo `packageManager` do `package.json`).

## Comandos
| Comando | O que faz |
|---|---|
| `pnpm install` | Instala as dependências (todas de desenvolvimento) e os hooks do git (veja Hooks). |
| `pnpm check` | Roda todas as checagens `check:*`, uma após a outra, mesmo depois de uma falha, e sai com erro se qualquer uma falhar. |
| `pnpm check:format` | Formato do Prettier, inclusive a ordem das classes do Tailwind (CODE-1). |
| `pnpm check:legacy-terms` | Termo do legado no nome ou no conteúdo de qualquer arquivo (PLAT-2). A lista de termos fica em `tools/checks/legacy-terms-config.ts`, o único arquivo que pode citá-los. |
| `pnpm check:lint` | ESLint: ordem alfabética (CODE-1), comentários (CODE-2), imports relativos (CODE-3), `any` (CODE-4), direção das dependências (STRUCT-2) e superfície pública das áreas de `src` (STRUCT-3). |
| `pnpm check:metadata` | Metadados de `client.ts` e `script.ts` contra o contrato, plataforma e produto da lista única e slug de cliente parecido com outro (STRUCT-4). |
| `pnpm check:names` | Nome de pasta e arquivo em kebab-case ASCII minúsculo e pasta de script em ação-elemento-local (CODE-5). |
| `pnpm check:pipeline-ceiling` | Arquivo da pipeline (`pipeline/**`, `CLAUDE.md`, `.claude/agents/*`) acima do teto de 150 linhas (`pipeline/when/repair.md`). |
| `pnpm check:secrets` | Segredo (token, chave, credencial) em qualquer arquivo, pelo secretlint com o preset recomendado (`.secretlintrc.json`), sem mostrar o valor (lei do `CLAUDE.md`). |
| `pnpm check:structure` | Entrada fora do lugar na raiz, em `src/`, `clients/`, `fixtures/` e `docs/`, inclusive arquivo obrigatório ausente na pasta de cliente ou de script (STRUCT-1). |
| `pnpm check:test` | Testes do Vitest, uma vez. |
| `pnpm check:types` | TypeScript estrito sobre todo o código (CODE-4). |
| `pnpm fix` | Formata com o Prettier e aplica as correções automáticas do ESLint. A ordem (CODE-1) só é corrigida sozinha onde não pode mudar o comportamento: tipos, nomes importados e exportados, listas sem efeito. Objeto, classe, enum, Set, Map, props de JSX, import que executa módulo e `case` que não é literal distinto continuam apontados pelo lint, mas a ordem é feita à mão. A política de cada regra de ordem fica em `tools/checks/sorting.ts`. |
| `pnpm test` | Vitest em modo observação. |

Cada falha cita a regra e diz como corrigir: o ID de `pipeline/rules/` ou, sem ID, a fonte (teto da pipeline, segredo, formato de commit). Nas checagens próprias, o arquivo aparece com caminho relativo à raiz, separado por `/` em qualquer sistema; o lint (formatador padrão do ESLint) mostra caminho absoluto. As checagens de código cobrem todo `.ts`, `.tsx`, `.js`, `.mjs` e `.cjs`, menos saídas geradas, dependências e `.scratch/`. As de estrutura, nomes, termos do legado e teto da pipeline cobrem toda pasta e arquivo que o git não ignora (pelo `.gitignore` da raiz); a de segredos também, pelo secretlint, que lê os `.gitignore`.

## Hooks
O lefthook (`lefthook.yml`) liga as checagens ao git. O `pnpm install` instala os hooks em `.git/hooks` pelo script de instalação do pacote `lefthook`, liberado em `allowBuilds` do `pnpm-workspace.yaml`; para reinstalar, `pnpm exec lefthook install`.

| Hook | O que roda |
|---|---|
| `commit-msg` | `node tools/checks/commit-message.ts <arquivo da mensagem>`, que recusa mensagem fora do formato. É o retorno cedo: confere o escopo contra os arquivos do índice. |
| `pre-commit` | `pnpm check` inteiro; qualquer falha bloqueia o commit. Sem arquivo no índice, o lefthook pula; `pnpm exec lefthook run pre-commit --force` roda assim mesmo. |
| `pre-push` | `node tools/checks/pushed-commits.ts`, que lê do git (pela entrada padrão) as refs que vão sair e confere a mensagem de cada commit novo contra os arquivos do próprio commit. É a verificação que vale; qualquer falha bloqueia o push. |

Formato de commit:
- Cabeçalho `tipo(escopo): descrição` ou `tipo: descrição`. Tipos: `chore`, `docs`, `feat`, `fix`, `refactor`, `test`. Corpo e rodapé livres.
- Commit cujos arquivos tocam `clients/<slug>`: o escopo é obrigatório e lista exatamente esses slugs, separados por vírgula, sem espaço (`feat(acme,beta): …`), e cada um é cliente existente (ou removido pelo próprio commit).
- Sem cliente tocado: escopo opcional, em kebab-case.
- Os clientes existentes são as pastas de `clients/` (`listClients` de `tools/meta/read.ts`).
- Arquivos do commit no `commit-msg`: os do índice (`git diff --cached`). No `pre-push`: os de cada commit que vai sair, lidos do próprio commit (`git show --name-only`; em merge, os que diferem de todos os pais). Commits novos são os que a ref local tem e a remota não (`git log <local> --not <remota>`); em ramo novo ou ref remota que não existe localmente, os que nenhum ramo remoto conhecido tem.
- Limite do `commit-msg` com `git commit --amend`: o git não avisa ao hook que é amend, e o índice tem só a mudança nova, não os arquivos do commit final. O hook pode aceitar errado (o commit já tocava `clients/acme` e a mensagem nova não tem escopo) ou recusar errado (o amend acrescenta `clients/beta` a um commit que tocava `clients/acme`, com `feat(acme,beta): …`). O aceite errado o `pre-push` recusa. Para o recusado errado, refaça o commit em vez de emendar: `git reset --soft HEAD~1` e depois `git commit`, que põe no índice todos os arquivos do commit final, e o hook confere certo.
- Sem cliente tocado no índice (caso do `git commit --amend` só de mensagem), o `commit-msg` aceita escopo com vírgula se todos os slugs são clientes existentes e distintos; o `pre-push` confere o resto.
- Commit recusado no `pre-push`: reescreva a mensagem antes do push, com `git commit --amend` só de mensagem, sem arquivo no índice (o último), ou `git rebase -i` (os anteriores). Se o `commit-msg` recusar, refaça o commit com `git reset --soft HEAD~1` e depois `git commit`.

## Estrutura
- Entradas de raiz, áreas de `src/` e tipos de arquivo por área: `tools/checks/structure-config.ts`. Nomes impostos por ferramenta, listados um a um em `tools/checks/names-config.ts`: `README.md` e `CLAUDE.md` em qualquer pasta, e as entradas de ponto da raiz (`.claude`, `.gitattributes`, `.gitignore`, `.node-version`, `.prettierignore`, `.secretlintrc.json`). O conteúdo de `.claude/` segue as regras normais de nome, e nenhum outro nome com ponto inicial passa. Mudar qualquer lista é decisão do humano.
- Cliente: `clients/<cliente>/client.ts`. Script: `clients/<cliente>/<ação-elemento-local>/`, com `entry.ts` ou `entry.tsx` e `script.ts`.

## Metadados
- Contrato: `tools/meta/contract.ts`. `client.ts` e `script.ts` fazem `export default { … } satisfies ClientMeta` (ou `ScriptMeta`), com `import type` do contrato; a validação roda em `pnpm check:metadata`, sobre os arquivos carregados.
- Cliente: `name`, `channels` (origens `https://`), `platforms` e `brandColors` (nome em kebab-case, cor `#rrggbb`).
- Script: `ticket` (`GEN-123`), `author` (usuário do GitHub), `date` (`AAAA-MM-DD`), `description`, `targetPages`, `platform` (uma das plataformas do cliente), `product` e `status` (`active`, `draft` ou `inactive`). O cliente vem da pasta.
- Lista única: `tools/meta/platforms.ts` e `tools/meta/products.ts`, que nascem vazias. Valor novo é uma linha `"valor-em-kebab-case": "Nome legível",` acrescentada junto com a demanda que o usa.
- Leitura dos clientes e scripts existentes, para outras ferramentas: `listClients` e `loadMetadata` em `tools/meta/read.ts`.

## Aliases
Todo import usa alias; a fonte única é o campo `imports` do `package.json`, lido por tipos, testes e Node.
- `#core`, `#ui`, `#platform`, `#features`: superfície pública da área (`src/<área>/index.ts`).
- `#core/*`, `#ui/*`, `#platform/*`, `#features/*`: interior da área, com a extensão do arquivo (`#core/dom/query.ts`).
- `#clients/*` e `#tools/*`: as pastas `clients/` e `tools/`.

## Checagem nova
- Regra de lint local: um arquivo em `tools/checks/` com o teste ao lado, ligada em `eslint.config.js` por `ruleSet`, que põe o ID e o "como corrigir" na mensagem.
- Regra de ordem (CODE-1) nova: entra em `fixPolicies` de `tools/checks/sorting.ts` com a sua política de correção automática (`always`, `never` ou a condição em que reordenar não muda o comportamento); regra sem política não carrega.
- Caminho na falha: relativo à raiz, com `/`. `listTree` de `tools/checks/tree.ts` já devolve assim; caminho vindo de fora (absoluto, do sistema) passa por `rootPath` de `tools/checks/report.ts`.
- Checagem própria: um arquivo em `tools/checks/` que devolve violações e as entrega a `report`, com o teste ao lado, e um script `check:<nome>` no `package.json`, que entra no `pnpm check` sozinho.
- O ID (ou a fonte, se a regra não tem ID) e o "como corrigir" de cada regra ficam em `tools/checks/pipeline-rules.ts`.
- Regras de lint por fonte de import (relativo, direção, superfície pública) leem os imports por `importSources` de `tools/checks/import-sources.ts`.

## Como trabalhar
Abra o Claude Code na raiz do repositório e faça o pedido. A pipeline começa em `CLAUDE.md`.
