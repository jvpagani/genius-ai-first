# Regras de Qualidade, Testes, Build e Publicação

Define o padrão de testes, o uso de ferramentas determinísticas, o contrato do build incremental e as garantias de publicação segura para os canais do Autódromo.

---

### QUA-01 · Ferramentas determinísticas antes de regras em texto

Toda convenção verificável mecanicamente sem julgamento caso a caso deve ser aplicada por ferramenta automática na suíte de checagens — e então podada do texto das regras (`ia/manutencao.md`).

- **Conjunto mínimo esperado na configuração inicial:**
  - **Tipos:** TypeScript (`tsc --noEmit`) em modo estrito com `noUncheckedIndexedAccess`.
  - **Lint:** ESLint puramente composicional (`eslint.config.ts`) com `typescript-eslint` (`projectService: true`), presets oficiais das tecnologias adotadas, Perfectionist alfabético e regras locais isoladas (bloqueio de imports relativos, direção de dependências, zero comentários).
  - **Formatação:** Prettier configurado em TypeScript (`prettier.config.ts`) + `eslint-config-prettier`.
  - **Saneamento:** Knip (`knip.ts`) para detectar arquivos mortos, exports órfãos e dependências não usadas.
  - **Segurança e integridade:** varredura de segredos e validação automática de metadados (`client.ts`, `plugin.ts`), estrutura de pastas e similaridade de slugs de clientes (`EST-04`).
  - **Hooks locais:** execução automática das checagens relevantes antes do commit, sem depender de memória do operador.
- **Verificação:** execução do comando agregador de checagens registrado em `ia/fatos.md`.

> **Por quê:** checagens determinísticas pegam 100% dos erros mecânicos com custo zero de contexto de IA.

---

### QUA-02 · Testes automatizados confiáveis e defensivos

Todo comportamento novo ou defeito corrigido recebe teste automatizado proporcional ao risco, que falharia de verdade se o comportamento voltasse a quebrar.

- **Como aplicar:**
  - **Camadas puras e ferramentas (`src/core/`, `src/autodromo/`, `tools/`):** testes unitários cobrindo parsing, validação de fronteiras (`BAS-02`), geração de rotas de preview (`autodromo.app`), cache, clientes de API com `fetch` simulado e regras de metadados/slugs.
  - **UI e plugins (`src/ui/`, `src/plugins/`, `clients/`, `globals/`):** testes em ambiente DOM (Vitest + DOM) sobre marcação realista ou fixture sanitizada de `fixtures/`, cobrindo obrigatoriamente:
    1. caminho feliz (resultado observável esperado no DOM ou chamada);
    2. âncora ausente na página (retorna cedo sem lançar exceção);
    3. dupla execução (idempotência — não duplica elementos nem efeitos);
    4. re-renderização do alvo pelo Autódromo ou falha de API externa (quando o plugin usa observador ou rede).
  - **Proibido:** testar apenas detalhes privados de implementação, pular testes (`.skip`) ou afrouxar asserções para passar.
- **Exceções:** se a infraestrutura de testes para aquele tipo de artefato ainda não estiver configurada (ex.: durante o início da configuração), declare explicitamente na entrega sem inventar stack não acordada.
- **Verificação:** execução da suíte de testes + inspeção dos testes alterados no diff.

> **Por quê:** no legado, a ausência total de testes fazia regressões serem descobertas apenas em produção nos sites dos clientes.

---

### QUA-03 · Retrocompatibilidade obrigatória em código compartilhado

Qualquer alteração em `src/` ou `globals/` preserva o comportamento anterior de todos os entrypoints que já a consomem.

- **Como aplicar:**
  - Antes de alterar um módulo compartilhado, identifique todos os entrypoints que o importam direta ou indiretamente.
  - Novos parâmetros ou opções são sempre opcionais, com valor padrão que reproduz o comportamento anterior.
  - Testes existentes do módulo não podem ser enfraquecidos; adicione testes cobrindo o novo caso e a preservação do comportamento antigo.
- **Exceções:** mudança incompatível autorizada explicitamente pelo humano antes da implementação, com lista de todos os entrypoints afetados revisados e recompilados na mesma entrega.
- **Verificação:** testes + build de todos os dependentes + revisão independente obrigatória.

> **Por quê:** com build orientado por grafo, uma mudança incompatível em módulo compartilhado se propaga automaticamente para múltiplos clientes.

---

### QUA-04 · Build incremental orientado por grafo e falha dura

O build compila exclusivamente entrypoints declarados (`clients/**/entry.ts(x)` e `globals/**/entry.ts(x)`), rastreia o grafo real de dependências e falha de forma inequívoca diante de qualquer erro.

- **Como aplicar:**
  - **Somente entrypoints geram saída:** arquivos de `src/` e auxiliares internos nunca viram arquivos soltos em `dist/`.
  - **Reconstrução por dependência:** alterar um arquivo em `src/` ou auxiliar importado invalida e recompila automaticamente todos os entrypoints que dependem dele — jamais dependa de edição manual em entrypoints para forçar rebuild.
  - **Falha dura:** se qualquer entrypoint falhar na compilação ou validação de compatibilidade (`ATD-06`), o comando termina com código de saída diferente de zero e não grava o artefato quebrado em cache nem em manifesto.
  - **Manifesto determinístico:** o build produz um manifesto dos artefatos válidos gerados para alimentar publicação e verificação.
- **Verificação:** execução do comando de build + testes automatizados do próprio script de build em `tools/`.

> **Por quê:** corrige diretamente as três falhas estruturais do legado (compilar módulos internos como scripts públicos, cache que ignorava imports alterados e builds com erro terminando com sucesso).

---

### QUA-05 · Publicação restrita à saída compilada e estabilidade de URL

A publicação em CDN envia exclusivamente os artefatos declarados de saída (`dist/`), e URLs já publicadas são tratadas como contratos públicos estáveis.

- **Como aplicar:**
  - **Nunca publique a raiz do repositório:** código-fonte (`src/`, `clients/`, `globals/`, `tools/`), pipeline (`AGENTS.md`, `CLAUDE.md`, `ia/`, `.claude/`), testes, fixtures e `docs/` nunca entram no bucket público.
  - **Estabilidade de URL:** nunca apague, mova ou renomeie um entrypoint já publicado sem aprovação explícita do humano (`AGENTS.md › Leis invioláveis`, item 3) e confirmação de que nenhum canal do Autódromo ainda carrega aquela URL.
  - **Limpeza de cache cirúrgica e rollback:** o fluxo de deploy deve purgar cache pelos caminhos exatos alterados e permitir reversão rápida e segura.
- **Verificação:** workflow de CI/CD revisado + Diff Gate de caminhos protegidos.

> **Por quê:** sincronizar a raiz com `--delete` no legado expunha arquivos internos na CDN e tirava scripts do ar sem aviso ao renomear ou mover arquivos.

---

### QUA-06 · Entrega rastreável com trecho de injeção

Todo entrypoint novo ou pronto para instalação no Autódromo acompanha o trecho de injeção gerado automaticamente a partir dos metadados de `plugin.ts`.

- **Como aplicar:**
  - O gerador em `tools/` lê `plugin.ts` (chamado, descrição, autor, data) e o caminho canônico de saída para imprimir o comentário HTML de rastreio e a tag `<script defer src="..."></script>` pronta para colar no canal do Autódromo.
  - Esse trecho vai apenas na entrega ao humano e no painel do Autódromo — nunca dentro do arquivo de código-fonte (`BAS-06`).
- **Verificação:** execução do comando gerador de trecho + revisão na entrega.

> **Por quê:** garante rastreabilidade do chamado dentro do painel do Autódromo sem sujar o código nem depender de URLs montadas manualmente.
