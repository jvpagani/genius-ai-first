# Fatos Operacionais do Projeto

Guarda exclusivamente informações verificadas que os agentes precisam para operar e que não estão explícitas no código nem no `README.md`.

## Estado da pipeline

`em configuracao-inicial`

<!-- Altere para `em uso` somente após concluir a configuração inicial do repositório (toolchain, checagens determinísticas, testes, build e validação real de todos os comandos abaixo). -->

## Checagens obrigatórias

Registre aqui **apenas comandos efetivamente executados e verificados**.

### Instalação (máquina nova ou clone limpo; instala os hooks pre-commit e commit-msg)

```bash
pnpm install --frozen-lockfile
```

### Completas (portão final do Orquestrador)

```bash
pnpm check
```

### Por escopo (usadas pelos implementadores durante a tarefa)

```bash
pnpm lockfile
pnpm exec prettier --check <caminho...>
pnpm format:fix
pnpm lint <caminho...>
pnpm typecheck
pnpm validate
pnpm test <filtro-de-caminho>
pnpm exec secretlint <caminho...>
pnpm knip
pnpm build [--filter <pasta>] [--concurrency <n>]
pnpm snippet <pasta-do-plugin> --origin https://<domínio>
pnpm inventory [--client <slug>|global:<grupo>/<escopo>] [--product <código>] [--status <status>]
```

`typecheck`, `validate` e `knip` sempre analisam o projeto inteiro. `build` inclui a checagem de compatibilidade ATD-06. O domínio da CDN ainda está em aberto (`docs/decisoes/0003-url-publica-e-trecho-de-injecao.md`), então `snippet` exige `--origin` ou `GENIUS_CDN_ORIGIN`.

## Caminhos protegidos

Qualquer criação, alteração ou remoção nestes caminhos exige autorização explícita em `Protegidos autorizados` na delegação, Diff Gate, revisão independente e destaque obrigatório na entrega (`ia/protecao.md`):

```text
AGENTS.md
CLAUDE.md
GEMINI.md
.claude/**
.codex/**
.agents/**
.agent/**
ia/**
docs/decisoes/**
src/**
globals/**
tools/**
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
.node-version
tsconfig.json
eslint.config.ts
prettier.config.ts
.prettierignore
vitest.config.ts
knip.ts
.secretlintrc.json
lefthook.yml
.gitattributes
.gitignore
.github/**
```

## Armadilhas conhecidas

Registre aqui **apenas** armadilhas concretas verificadas que o código ou as ferramentas ainda não impedem sozinhas. Remova assim que virarem checagem automática ou deixarem de existir.

- **Validador de scripts do Autódromo Clássico:** ao salvar uma tag `<script src>` num canal do Autódromo Clássico, a plataforma baixa e processa o arquivo com `Uglifier.compile(conteúdo, harmony: true)` (`uglifier` 4.1.20 em `autodromo_eleanor`). Sintaxes não suportadas por essa versão (como `??`, `?.`) e determinados padrões (como o middleware `size` do `@floating-ui/dom`) fazem o Autódromo recusar o salvamento da tag. Com os padrões do gem (`collapse_vars: true`, `reduce_vars: false`), o motor também quebra com qualquer declaração por desestruturação, o que o build contorna com a etapa Babel (`docs/decisoes/0004-rebaixamento-de-desestruturacao.md`). `pnpm build` reproduz o validador com `uglify-es` 3.3.10 e falha diante de recusa (`ATD-06`), até confirmação de que a restrição não se aplica mais.
- **Preview do Autódromo altera o caminho da URL:** em ambientes de preview (`*.autodromo.app`), o `pathname` inicia com `/<slug-do-canal>/...`. Nunca compare `window.location.pathname` por igualdade exata; use sempre adaptador próprio em `src/autodromo/` (`ATD-03`).
