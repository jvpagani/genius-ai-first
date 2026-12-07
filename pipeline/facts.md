# Fatos do repositório

Estado: em construção.

- Checagens: `pnpm check` agrega todas; o README lista cada uma. Os hooks do git rodam `pnpm check` antes do commit e validam a mensagem de commit.
- Agregadores: `package.json`, `eslint.config.js`, `tools/checks/pipeline-rules.ts`, `tools/checks/structure-config.ts` e `README.md`.
- Armadilhas:
  - `pnpm fix`, `pnpm add` e `pnpm approve-builds` escrevem arquivos protegidos pelo Bash, sem o pedido de confirmação.
  - Lint e tipos não olham `.scratch/`: violação de demonstração para eles fica fora dela, e sai antes do retorno.
  - Git dentro de `.scratch/` sem `.git` próprio age no repositório real. Repositório de teste: o comando aborta se `git init` ou `cd` falhar (`set -e`).
- Limite de encomendas simultâneas e recursos exclusivos: nenhum ainda.
