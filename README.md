# Genius

Repositório de plugins e customizações da equipe **Genius** (Autoforce) para canais construídos na plataforma **Autódromo**.

> **Estado atual:** fundação local configurada (toolchain TypeScript, lint, formatação, validação de estrutura e metadados, varredura de segredos, Knip, testes e hooks de Git). Build dos plugins, stack de interface e publicação ainda não foram configurados.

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

| Comando                                                                     | O que faz                                                                                                                                             |
| :-------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                                                | Portão completo: lockfile, formatação, lint, tipos, estrutura/metadados, segredos, Knip e testes. Sai com código diferente de zero em qualquer falha. |
| `pnpm lockfile`                                                             | Falha se `pnpm-lock.yaml` divergir de `package.json`/`pnpm-workspace.yaml`, sem alterar arquivos (sem rede quando o cache local já existe).           |
| `pnpm format`                                                               | Verifica a formatação com Prettier.                                                                                                                   |
| `pnpm format:fix`                                                           | Aplica a formatação do Prettier.                                                                                                                      |
| `pnpm lint [caminho...]`                                                    | ESLint com regras tipadas, ordenação alfabética, imports por alias, direção entre camadas e zero comentários.                                         |
| `pnpm typecheck`                                                            | Verificação de tipos estrita (`tsc --noEmit`).                                                                                                        |
| `pnpm validate`                                                             | Valida estrutura de pastas, nomes, `client.ts`, `plugin.ts` e similaridade de slugs de clientes.                                                      |
| `pnpm inventory [--client <slug>] [--product <código>] [--status <status>]` | Lista os plugins por cliente, produto e status a partir dos metadados.                                                                                |
| `pnpm secrets`                                                              | Varredura de segredos com Secretlint.                                                                                                                 |
| `pnpm knip`                                                                 | Detecta arquivos, exports e dependências sem uso.                                                                                                     |
| `pnpm test [filtro]`                                                        | Testes com Vitest (unitários em Node e de DOM com happy-dom).                                                                                         |

## Hooks de Git

- **`pre-commit`:** formatação, lint, segredos e testes relacionados sobre os arquivos em stage, além de lockfile (quando manifesto, lockfile ou workspace estiverem em stage), tipos, validação de estrutura/metadados e Knip no projeto inteiro.
- **`commit-msg`:** exige [Conventional Commits](https://www.conventionalcommits.org/pt-br/) com descrição em pt-BR, no formato `tipo(escopo opcional)!: descrição` (tipos: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`). Mensagens automáticas do Git (merge, revert, fixup, squash e amend) passam sem bloqueio.

## Dependências e atualização

- Todas as dependências de desenvolvimento usam versão exata em `package.json` (`saveExact`), e o `pnpm-lock.yaml` fixa toda a árvore. Reinstalar nunca muda versões; atualizar é sempre uma ação explícita.
- Para atualizar: `pnpm update --latest <pacote...>` seguido de `pnpm check`. Pacotes acoplados sobem juntos e só quando as faixas de peer aceitarem a combinação (por exemplo, `typescript` só sobe de minor quando a versão de `typescript-eslint` declarar suporte).
- `strictPeerDependencies` faz a resolução falhar diante de peer ausente ou incompatível, e `minimumReleaseAge` (1 dia) recusa versões publicadas há menos de 24 horas. Se uma atualização falhar, descarte as alterações em `package.json` e `pnpm-lock.yaml` (por exemplo, `git restore`): o pnpm pode deixar o lockfile reescrito mesmo quando a resolução falha. `pnpm lockfile` (parte do `pnpm check` e do `pre-commit`) detecta esse estado divergente e falha sem modificar nada. O projeto desliga `verifyDepsBeforeRun`, então `pnpm run` nunca reinstala dependências por conta própria: após mudar dependências ou puxar alterações do lockfile, rode `pnpm install`.

## Governança e arquitetura

- Guia da pipeline para pessoas: [ia/README.md](ia/README.md)
- Instruções carregadas pelos agentes: [AGENTS.md](AGENTS.md)
- Análise inicial e decisões de arquitetura: [docs/analise-e-decisoes.md](docs/analise-e-decisoes.md)
