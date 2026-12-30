# Genius

Repositório de plugins e customizações da equipe **Genius** (Autoforce) para canais construídos na plataforma **Autódromo**.

> **Estado atual:** fundação local configurada (toolchain TypeScript, lint, formatação, validação de estrutura e metadados, varredura de segredos, Knip, testes, hooks de Git), build incremental dos plugins com checagem de compatibilidade do Autódromo, stack de interface (Preact + Tailwind CSS v4) e gerador do trecho de injeção. Deploy, CI e publicação em CDN ainda não foram configurados.

## Pré-requisitos

- **Node.js** 24 LTS (`>=24.0.0`) ou 26 em diante. A linha 25 não é suportada pelo Vitest. `.node-version` indica a linha recomendada (24) para gerenciadores de versão como fnm ou mise.
- **pnpm** 11 ou superior, instalado pelo [método oficial](https://pnpm.io/installation). A versão efetiva do projeto fica fixada em `packageManager` (`package.json`) e no lockfile; o pnpm instalado baixa e executa essa versão automaticamente.
- **Git**. No Windows, o Git for Windows já inclui o shell usado pelos hooks.

Nenhuma outra ferramenta global é necessária: Lefthook, TypeScript, ESLint e demais ferramentas vêm das dependências do projeto.

## Instalação em máquina nova

```bash
git clone <url-do-repositorio> genius
cd genius
pnpm install --frozen-lockfile
pnpm check
```

- `pnpm install --frozen-lockfile` instala exatamente as versões do `pnpm-lock.yaml` (falha se o lockfile estiver desatualizado) e, pelo script `prepare`, instala os hooks `pre-commit` e `commit-msg` do Lefthook.
- `engineStrict` recusa a instalação com Node.js ou pnpm fora dos pré-requisitos.
- `pnpm check` deve terminar sem erro antes de qualquer alteração.

## Comandos

| Comando                                                                     | O que faz                                                                                                                                                    |
| :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                                                | Portão completo: lockfile, formatação, lint, tipos, estrutura/metadados, segredos, Knip, testes e build. Sai com código diferente de zero em qualquer falha. |
| `pnpm lockfile`                                                             | Falha se `pnpm-lock.yaml` divergir de `package.json`/`pnpm-workspace.yaml`, sem alterar arquivos (sem rede quando o cache local já existe).                  |
| `pnpm format`                                                               | Verifica a formatação com Prettier.                                                                                                                          |
| `pnpm format:fix`                                                           | Aplica a formatação do Prettier.                                                                                                                             |
| `pnpm lint [caminho...]`                                                    | ESLint com regras tipadas, ordenação alfabética, imports por alias, direção entre camadas e zero comentários.                                                |
| `pnpm typecheck`                                                            | Verificação de tipos estrita (`tsc --noEmit`) e, em seguida, do código de navegador sem tipos do Node (`tsconfig.browser.json`).                             |
| `pnpm validate`                                                             | Valida estrutura de pastas, nomes, `client.ts`, `plugin.ts` e similaridade de slugs de clientes.                                                             |
| `pnpm inventory [--client <slug>] [--product <código>] [--status <status>]` | Lista os plugins por cliente, produto e status a partir dos metadados.                                                                                       |
| `pnpm secrets`                                                              | Varredura de segredos com Secretlint.                                                                                                                        |
| `pnpm knip`                                                                 | Detecta arquivos, exports e dependências sem uso.                                                                                                            |
| `pnpm test [filtro]`                                                        | Testes com Vitest (unitários em Node e de DOM com happy-dom).                                                                                                |
| `pnpm build [--filter <caminho>] [--concurrency <n>]`                       | Build incremental dos entrypoints em `dist/` com manifesto. Detalhes em [Build dos plugins](#build-dos-plugins).                                             |
| `pnpm snippet <plugin> [--origin <https://domínio>]`                        | Imprime o trecho de injeção do plugin para colar no Autódromo. Detalhes em [Trecho de injeção](#trecho-de-injeção).                                          |

## Build dos plugins

`pnpm build` compila somente `clients/**/entry.ts(x)` e `globals/**/entry.ts(x)` com esbuild, cada um em um bundle IIFE minificado (alvo ES2017, sem `??` nem `?.`), sem criar globais em `window`.

- **Saída:** `dist/genius/<pasta-do-plugin>.js` (por exemplo, `dist/genius/clients/<cliente>/<produto>/<slug>.js`), espelhando a URL pública `<origem>/genius/...`, e `dist/manifest.json` com origem, caminho de saída, tamanho e SHA-256 de cada artefato, em ordem determinística.
- **Estilos:** classes Tailwind com prefixo `tw:` geram, por entrypoint, apenas o CSS usado (com `!important` e sem o reset `preflight`), injetado pelo próprio bundle em um único `<style>` mesmo se o script rodar duas vezes. No bundle, o build troca `tw:` por um prefixo exclusivo do plugin, para que o CSS de um não afete o de outro na mesma página (ADR 0005). O tema base fica em `src/ui/styles/index.css`.
- **Compatibilidade com o Autódromo:** cada bundle passa pelo `uglify-es` 3.3.10 com as mesmas opções que o Autódromo Clássico usa (`Uglifier.compile(..., harmony: true)` do gem `uglifier` 4.1.20). Recusa do validador é falha do build. Como esse motor quebra em declarações com desestruturação (como `const { a } = b` ou `const [valor, definir] = useState()`), que o esbuild não rebaixa, cada bundle passa antes por uma etapa de Babel restrita a `@babel/plugin-transform-destructuring` (ADR 0004), com os helpers mantidos dentro do IIFE.
- **Cache incremental:** fica em `.cache/build/` (ignorado pelo Git). Um entrypoint só é recompilado quando muda o conteúdo de algum arquivo que ele realmente importa (direta ou indiretamente, incluindo a folha de estilos e o próprio Tailwind) ou quando mudam as versões e a configuração do build (esbuild, Babel, Tailwind e validador), `package.json`, `pnpm-lock.yaml` ou `tsconfig.json`.
- **Falha dura:** erro de compilação, de CSS ou do validador em qualquer entrypoint termina com código diferente de zero, indica o entrypoint e deixa `dist/` vazio (sem manifesto nem bundle antigo). O artefato quebrado não entra no cache.
- **Opções:** `--filter <caminho>` compila só os entrypoints sob uma pasta (cliente, produto ou plugin; o manifesto registra o filtro). `--concurrency <n>` (ou `GENIUS_BUILD_CONCURRENCY`) limita quantos entrypoints compilam ao mesmo tempo; o padrão é o número de CPUs, até 4.

## Trecho de injeção

`pnpm snippet <pasta-do-plugin|plugin.ts> --origin https://<domínio>` valida o `plugin.ts` e imprime um comentário HTML de rastreio (chamado, descrição, autor, data, produto, páginas e status) seguido de `<script defer src="<origem>/genius/<pasta-do-plugin>.js"></script>`.

- A origem é obrigatória e vem de `--origin` ou da variável `GENIUS_CDN_ORIGIN`: apenas `https://` e domínio, sem caminho. Nenhum domínio fica gravado no código (ADR 0003).
- O trecho vai só para a entrega e para o painel do Autódromo; nunca para arquivos do repositório.

## Hooks de Git

- **`pre-commit`:** formatação, lint, segredos e testes relacionados sobre os arquivos em stage, além de lockfile (quando manifesto, lockfile ou workspace estiverem em stage), build incremental (quando houver código, estilo ou configuração em stage), tipos, validação de estrutura/metadados e Knip no projeto inteiro.
- **`commit-msg`:** exige [Conventional Commits](https://www.conventionalcommits.org/pt-br/) com descrição em pt-BR, no formato `tipo(escopo opcional)!: descrição` (tipos: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`). Mensagens automáticas do Git (merge, revert, fixup, squash e amend) passam sem bloqueio.

## Dependências e atualização

- Todas as dependências de desenvolvimento usam versão exata em `package.json` (`saveExact`), e o `pnpm-lock.yaml` fixa toda a árvore. Reinstalar nunca muda versões; atualizar é sempre uma ação explícita.
- Scripts de instalação de dependências ficam bloqueados (`allowBuilds` em `pnpm-workspace.yaml`). O esbuild funciona sem o seu script, usando o binário do pacote opcional da plataforma. O `uglify-es` fica fixo em 3.3.10, a versão embutida no gem `uglifier` 4.1.20 do Autódromo; não o atualize sem confirmar que o validador da plataforma mudou (ADR 0001).
- Para atualizar: `pnpm update --latest <pacote...>` seguido de `pnpm check`. Pacotes acoplados sobem juntos e só quando as faixas de peer aceitarem a combinação (por exemplo, `typescript` só sobe de minor quando a versão de `typescript-eslint` declarar suporte).
- `strictPeerDependencies` faz a resolução falhar diante de peer ausente ou incompatível, e `minimumReleaseAge` (1 dia) recusa versões publicadas há menos de 24 horas. Se uma atualização falhar, descarte as alterações em `package.json` e `pnpm-lock.yaml` (por exemplo, `git restore`): o pnpm pode deixar o lockfile reescrito mesmo quando a resolução falha. `pnpm lockfile` (parte do `pnpm check` e do `pre-commit`) detecta esse estado divergente e falha sem modificar nada. O projeto desliga `verifyDepsBeforeRun`, então `pnpm run` nunca reinstala dependências por conta própria: após mudar dependências ou puxar alterações do lockfile, rode `pnpm install`.

## Governança e arquitetura

- Guia da pipeline para pessoas: [ia/README.md](ia/README.md)
- Instruções carregadas pelos agentes: [AGENTS.md](AGENTS.md)
- Análise inicial e decisões de arquitetura: [docs/analise-e-decisoes.md](docs/analise-e-decisoes.md)
