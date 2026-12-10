# Análise Inicial e Decisões de Design · Genius AI-First

Documento de referência curta que sintetiza: (1) o núcleo de `agent-pipeline-base`, (2) o núcleo funcional versus o legado de `autoforce/genius-plugins`, (3) o diagnóstico do estado anterior descartado de `genius-ai-first`, (4) as decisões de design desta nova pipeline e (5) as perguntas em aberto para a etapa de configuração inicial.

---

## 1. Análise de `agent-pipeline-base`

### Núcleo central e relação entre peças

`agent-pipeline-base` separa governança de stack em camadas:

- **Camada 0 (`nucleo/`):** 100% agnóstica de tecnologia.
  - `AGENTS.md` (importado por `CLAUDE.md` via `@AGENTS.md`): contrato único com papéis, 7 leis invioláveis, precedência e roteamento de contexto mínimo.
  - **Orquestrador (`fluxo.md`) → Implementador (`implementador.md`) → Revisor (`revisor.md` + `revisao.md`):** execução estritamente sequencial, 3 níveis de executores (`executor-rapido`, `executor-padrao`, `executor-avancado`) e auditor independente somente leitura com contexto limpo.
  - **Revisão anti-viés e convergente:** portão determinístico obrigatório antes do revisor, 3 filtros obrigatórios (leitura fora do diff, auto-refutação ativa e exclusões absolutas), snapshots limpos via `GIT_INDEX_FILE` + `git write-tree` nos ciclos 2–5, direito de contestação fundamentada pelo implementador e teto de 5 ciclos com triagem obrigatória após o ciclo 2.
  - **Proteção sem fricção (`protecao.md`):** zero `Edit(...)` em `permissions.ask`; apenas comandos destrutivos em `permissions.deny`; caminhos sensíveis declarados em `ia/fatos.md`, autorizados por delegação, checados no Diff Gate e auditados pelo revisor.
  - **Anti-inchaço (`manutencao.md`) e descoberta (`mapa.md`):** pipeline congelada por padrão, Escada de Remédios (priorizando menos texto ou checagem automática antes de regra nova), poda de regras 100% garantidas por linter ("Contexto vs. Lei") e Mapa de Capacidades macro (1 linha + pasta de entrada, sem documentar código).
- **Camadas 1 e 2 (`templates/`):** bases componíveis (`typescript`, `monorepo-ts`, stacks web/mobile/backend) regidas pela cláusula de senso crítico vivo (nunca copiar às cegas; mesclar substituindo sem empilhar).

### Pontos fortes, fracos e essencial vs. acessório

- **Fortes:** autonomia real do implementador (sem listas fechadas de arquivos), combate estrutural a falsos positivos na revisão, proteção sem fadiga de aprovação, governança congelada, agnóstica de ferramenta (`AGENTS.md`) e descoberta rápida via mapa macro.
- **Limitações para o Genius:** não possui template para repositórios multi-cliente de scripts injetados em plataforma externa (isolamento de CSS/JS, compatibilidade com validador de host, estabilidade de URLs em CDN) e o `mapa.md` sozinho não substitui um registro canônico de clientes/plugins quando há centenas de canais.
- **Essencial (adotado e adaptado):** `AGENTS.md` + `CLAUDE.md`, separação Orquestrador/Implementador/Revisor, 3 níveis de executores, revisão anti-viés com snapshots, proteção via Diff Gate, congelamento/poda, `fatos.md`, `mapa.md`, `pendencias.md`, regras coesas e adaptador `.claude/`.
- **Acessório (não trazido):** `ADOCAO.md`, templates de Next.js/Expo/NestJS/monorepo, regras de Docker (`FER-05`) e adaptadores de ferramentas ainda não adotadas (Codex/Antigravity podem ser espelhados depois se o time adotá-los).

---

## 2. Análise de `autoforce/genius-plugins`

### Como funciona e como se relaciona com o Autódromo

O repositório legado (7.277 commits entre maio/2022 e dezembro/2026; 7.744 arquivos; ~2,7 GB) reúne customizações do time **Genius** injetadas em canais da plataforma **Autódromo**:

- **Produtos e gerações do Autódromo observados no código:** `sd`, `ws`, `ps`, `pg`, `pm`, `lp`, `pa`, `pc`, `lm`, `ts`, `blog` (além de `all`/`general`). Convivem duas gerações: **Autódromo Clássico** (tags `<meta>` `auto_api_*`/`channel_pack`/`auto_layer_*`, atributos `data-*`, formulários e hooks em `window`, APIs `api.autodromo.app/v1` e `/v2`, preview em `*.autodromo.app/<slug>/`) e **Workspace (`ws`)** (Next.js com `script#__NEXT_DATA__`).
- **Ciclo atual:** chamado N1 → ajuste de dado/asset (N2) ou código (N3/Genius) → edição em `scripts/clientes/<cliente>/produtos/<produto>/` ou `scripts/global/` → `build-scripts.js` compila todo `scripts/**/*.{js,ts,jsx,tsx}` com Vite em IIFE (`es2017` sem `??`/`?.`, Preact, Tailwind v4 com prefixo `tw:` + `important` e `@source` dinâmico) → push direto na `main` roda `aws s3 sync ./ s3://static.autoforce.com/plugins/ --delete` + purge na Cloudflare → `cdn-url.ts` gera comentário HTML + `<script defer src="...">` colado no painel do Autódromo.
- **Restrição crítica descoberta no código:** ao salvar uma tag `<script src>` no Autódromo Clássico, `assets_validator.rb` (`autodromo_eleanor`) reprocessa o script com `uglifier` 4.1.20 (`harmony: true`), que quebra em `??`, `?.` e no middleware `size` do `@floating-ui/dom`.

### Evolução, pontos fortes, fraquezas e duplicações

- **Evolução:** 2022–2023 (JS cru + jQuery + URLs `legado.autoforce.com.br`) → 2024 (ESLint/Prettier + banimento de jQuery) → 2025 (Vite, TypeScript, Preact, Tailwind v4, adaptadores `atd-tools`/`workspace-tools`/`dom-tools`, componentes `*-a11y`, APIs tipadas) → 2026 (patches de OOM em lotes, guarda IIFE, escopo de Tailwind por entrypoint, purge por prefixo e primeira pipeline de IA em nov/2026).
- **Fortes:** abstrações maduras para dores reais do Autódromo (ciclo de vida seguro, rotas compatíveis com preview, re-renderização via `MutationObserver`, disparo de eventos nativos em inputs React, wrappers dos formulários nativos de conversão, carregamento adiado de tags de terceiros) e o princípio `REP-1` (zero dado de cliente em código global).
- **Fraquezas e legado crítico:**
  - **2,7 GB de binários no Git** (3.589+ imagens, 738+ PDFs/arquivos, vídeos) e `aws s3 sync ./ --delete` expondo até `CLAUDE.md`, `pipeline/` e `cards.md` (anotações internas) na CDN pública e tirando scripts do ar ao renomear/mover arquivos.
  - **Duplicação severa de clientes e scripts:** 294 pastas em `scripts/clientes/` com dezenas de duplicatas, erros de digitação e inversões (`remotors`/`gruporemotors`/`grupo-remotors`, `via-norte`/`grupo-vianorte`/`grupo-via-norte`, `automob`/`grupo-automob`, `geely-brasil`/`gelly`, `guiato`/`guiauto`, `hit-honda`/`honda-hit`, `aribé`, `mercedes-benz` duplicado na raiz de `scripts/`); centenas de scripts temáticos repetidos (460 `form`, 314 `whatsapp`/`wpp`, 183 `unidade`, 176 `menu`, 155 `footer`); 140 scripts fora de `produtos/` e códigos fora do padrão (`wps`, `workspace`, `pi`); 25+ arquivos globais contaminados com dados de clientes.
  - **Build e checagens frágeis:** compila módulos internos como `.min.js` públicos; `.build-cache.json` faz hash apenas do entrypoint (obrigando a "tocar" entrypoints com espaço no final para propagar mudança em módulo); build sai com código 0 mesmo com 4 scripts quebrados na `main`; zero testes automatizados; zero typecheck em CI; pre-commit ignora `.ts`/`.tsx` e quebra em 38/60 `.js` legados + CRLF no Windows; `npm` e `yarn` misturados e múltiplas libs redundantes (`swiper` vs. `@splidejs/splide`, `react-icons` vs. `lucide-react`, `vanilla-extract` + `simplestyle-js` + Tailwind).

### Separação: Núcleo (vai para o novo modelo) vs. Legado (fica para trás)

| Núcleo funcional (preservar como conceito)                                                               | Legado (não migrar)                                                                              |
| :------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| Separação estrita entre código reutilizável/global (zero dado de cliente) e entrypoints finos de cliente | Código antigo em `.js` cru, jQuery, `legado.autoforce.com.br` e os 7.744 arquivos do repo antigo |
| Conhecimento tipado e verificado do Autódromo (produtos, Clássico vs. Workspace, preview, Uglifier)      | Seletores/globais presumidos sem evidência e dados de cliente hardcoded em globais               |
| Bundles IIFE autocontidos + isolamento de CSS + resiliência a re-renderização e dupla execução           | Compilar módulos internos como saída pública e `aws s3 sync ./ --delete`                         |
| Build incremental por grafo de dependências com falha dura                                               | Cache por hash de arquivo único (hack de espaço em branco) e build que ignora falhas             |
| Registro canônico de clientes/plugins + geração automática de trecho `<script defer>`                    | 294 pastas com slugs duplicados, `cards.md`, arquivos soltos na raiz e 2,7 GB de mídia no Git    |

---

## 3. Diagnóstico do estado anterior de `genius-ai-first` (descartado)

O estado no commit `002309f` foi inspecionado antes da remoção na branch nova e descartado por apresentar:

1. **Subagentes frágeis e desalinhados:** apenas `executor-1`/`executor-2`/`reviewer` com IDs versionados hardcoded (`claude-sonnet-5-5`, `claude-opus-5-5`), apenas `CLAUDE.md` (sem `AGENTS.md`) e paralelismo com cerimônia de agregadores (`pipeline/when/parallel.md`).
2. **Pipeline de geração anterior já superada:** `Raia` fechada microgerenciando arquivos exatos; 24 regras `Edit(...)` em `permissions.ask` (gerando fadiga e já contornadas via shell segundo o próprio `pipeline/backlog.md`); teto arbitrário de 150 linhas (`pipeline-ceiling.ts`); revisão de no máximo 2 ciclos sem protocolo anti-viés/auto-refutação nem contestação; pipeline auto-mutável (`repair.md`: "aplique sem pedir ok").
3. **Confusões e alucinações de domínio:** `tools/meta/platforms.ts` vazio tratando "plataformas" no plural como se o Autódromo não fosse a plataforma central; omissão completa de plugins globais (`globals/`) e da restrição real do validador Uglifier do Autódromo; `styles.md` fixando números de experimento não verificáveis (`"5 a 7 de 17 estilos"`) e arquitetura complexa de remoção de `@layer`/Shadow DOM antes de existir build; bloqueio teatral do termo `"genius-plugins"` (`legacy-terms-config.ts`).
4. **Excesso prematuro de código de guarda-corpos (66 arquivos):** dezenas de scripts customizados em `tools/checks/` escritos antes do primeiro build ou plugin, misturando `eslint.config.js` com `prettier.config.ts`, acoplando código browser a subpath imports `#core/*.ts` do Node 24 e codificando um plano em 8 fases (`Fase 2`..`Fase 8`) com stack fechada sem validação.

---

## 4. Decisões de design desta nova pipeline

1. **Base fiel ao núcleo de `agent-pipeline-base`:** `AGENTS.md` (fonte única) + `CLAUDE.md` (`@AGENTS.md`), execução sequencial, 3 níveis de executores (`executor-rapido`, `executor-padrao`, `executor-avancado`), `revisor` independente anti-viés (5 ciclos, triagem pós-ciclo 2, snapshots por `git write-tree`), proteção sem `Edit(...)` em `permissions.ask` e congelamento da pipeline.
2. **Vocabulário e camadas alinhadas ao domínio real:** `src/autodromo/` substitui `src/platform/` genérico; catálogo oficial de produtos do Autódromo em `ATD-03`; suporte explícito tanto a `clients/<cliente>/<produto>/<slug>/` quanto a `globals/<produtos|marcas>/<escopo>/<slug>/`, ambos subordinados a `ATD-02` (zero dado de cliente fora de `clients/`).
3. **Defesa em 3 camadas contra scripts duplicados e perda de contexto:**
   - `ia/mapa.md` (índice macro de `src/` e `globals/`, 1 linha por capacidade, zero documentação de código);
   - `client.ts` + `plugin.ts` validados por checagem de similaridade de slug + comando de inventário (`EST-04`);
   - Portão pré-criação obrigatório + Regra de Dois (`EST-05`: 2ª ocorrência promove para `src/plugins/`, nunca copia), combinado a ADRs curtos em `docs/decisoes/` e `autoMemoryEnabled: false`.
4. **Idioma intencional por camada (`EST-03`):** documentação e UI em pt-BR; código e camadas técnicas (`src/`, `tools/`) em inglês; slugs de clientes e plugins (`clients/`, `globals/`) em português ASCII `kebab-case` (`<verbo-infinitivo>-<elemento>-<local>`) para coincidir diretamente com os chamados e evitar traduções concorrentes.
5. **Regras curtas, coesas e sem empilhamento:** 5 arquivos em `ia/regras/` (`base.md`, `estrutura.md`, `autodromo.md`, `visual.md`, `qualidade.md`), mesclando princípios universais + TypeScript em `base.md`, trazendo as regras visuais de frontend adaptadas ao Genius em `visual.md` e prevendo poda do texto assim que as checagens determinísticas forem implementadas.
6. **Subagentes com aliases oficiais do Claude Code e esforços calibrados:** `executor-rapido` (`haiku`, `effort: max`), `executor-padrao` (`sonnet`, `effort: medium`), `executor-avancado` (`opus`, `effort: medium`) e `revisor` (`opus`, `effort: xhigh`), evitando IDs versionados frágeis.

---

## 5. Explicitamente fora do escopo

- Migração de scripts, estilos ou arquivos do repositório legado `autoforce/genius-plugins`.
- Versionamento de mídia binária pesada (imagens de campanha, PDFs, vídeos) no repositório Git de código.
- Publicação da raiz do repositório na CDN (apenas artefatos compilados de `dist/` serão publicáveis).
- Commit, push ou deploy automáticos sem autorização expressa do humano.
- Implementação de plugins, adaptadores do Autódromo ou código de runtime nesta entrega (foco exclusivo na base e nas regras de trabalho).
- Fluxo operacional restrito para suporte N2 nesta versão inicial (a arquitetura de dados isolados no topo de `entry.ts` já prepara o terreno caso o time decida ativá-lo depois).

---

## 6. Perguntas em aberto

Pontos incertos sobre o Autódromo, infraestrutura e operação que **não foram assumidos** e devem ser fechados antes ou durante a configuração inicial:

1. **Infraestrutura de CDN, homologação e CI/CD:** qual bucket S3/CDN e qual prefixo de URL pública (isolado de `static.autoforce.com/plugins/` do legado?) serão usados por `genius-ai-first`, e haverá ambiente de homologação/staging antes da produção?
2. **Hospedagem de assets estáticos (imagens, PDFs, vídeos):** onde arquivos binários de clientes serão armazenados para não repetir os 2,7 GB no Git (bucket/CLI dedicado de upload, painel do Autódromo ou outro serviço)?
3. **Atuação do suporte N2 no novo repositório:** o N2 continuará editando dados de cliente diretamente neste repositório (justificando adicionar um perfil restrito no futuro) ou apenas o time Genius (N3) operará `genius-ai-first`?
4. **Validador de scripts do Autódromo (`uglifier` 4.1.20):** a restrição de `assets_validator.rb` continua valendo em 2026 para todos os produtos do Autódromo Clássico? Ela também se aplica ao Workspace (`ws`)? Devemos incluir uma etapa automática de validação de compatibilidade no build?
5. **Stack técnica da configuração inicial:** confirmar as escolhas antes de rodar o setup inicial:
   - Node.js LTS e gerenciador de pacotes (ex.: `pnpm`);
   - bundler para IIFE incremental por grafo de dependências (ex.: Vite vs. esbuild puro);
   - stack de UI e isolamento de CSS (ex.: Preact + Tailwind CSS v4 com prefixo `tw:` e `important`, já provada no legado, ou outra abordagem);
   - navegador/ferramenta para validação visual local em página real (ex.: Playwright ou extensão de navegador).
6. **Idioma dos slugs de plugin (`EST-03`):** confirmar a decisão provisória de manter slugs em português ASCII (`adicionar-carrossel-marcas`) em `clients/` e `globals/`, ou se o time prefere tudo em inglês.
7. **Ciclo de vida de plugins desativados na CDN:** ao marcar um plugin como `status: 'inactive'`, o arquivo publicado permanece na CDN indefinidamente, passa por período de carência ou vira um bundle vazio (no-op) para não gerar erro 404 em canais que ainda carregam a tag?
8. **Modelos nos subagentes do Claude Code:** confirmar se `haiku` / `sonnet` / `opus` atende ao plano/cota do time ou se preferem `sonnet` também no `executor-rapido`.
