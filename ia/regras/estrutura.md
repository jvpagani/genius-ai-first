# Regras de Estrutura, Nomes e Anti-Duplicação

Define onde cada tipo de código mora, como módulos podem se importar, como clientes e plugins são identificados e como evitar scripts duplicados e perda de contexto.

---

### EST-01 · Áreas fechadas do repositório

Todo arquivo do repositório pertence a uma área com responsabilidade única. Arquivos soltos na raiz ou fora da sua área são proibidos.

- **Estrutura alvo do repositório:**

```text
genius-ai-first/
├── AGENTS.md / CLAUDE.md / README.md
├── .claude/                         # Adaptador do Claude Code
├── ia/                              # Pipeline dos agentes (congelada por padrão)
├── docs/                            # Análise inicial e ADRs em docs/decisoes/
├── src/
│   ├── core/                        # Runtime genérico (DOM, cache, ciclo de vida, fila) — sem Autódromo nem cliente
│   ├── autodromo/                   # Adaptadores tipados do Autódromo (Clássico, Workspace, APIs, forms nativos)
│   ├── ui/                          # Primitivos visuais acessíveis e isolados — sem acoplamento a cliente
│   └── plugins/                     # Plugins reutilizáveis parametrizáveis — zero dado de cliente
├── clients/
│   └── <cliente-slug>/
│       ├── client.ts                # Metadados canônicos do cliente
│       └── <produto>/
│           └── <acao-elemento-local>/
│               ├── plugin.ts        # Metadados do plugin (chamado, produto, páginas, status)
│               ├── entry.ts(x)      # Único entrypoint compilado (dados no topo + composição)
│               ├── entry.test.ts(x) # Testes do entrypoint
│               └── <unidade>/       # Opcional: unidades internas do plugin (EST-07)
├── globals/
│   └── <produtos|marcas>/<escopo>/<acao-elemento-local>/
│       ├── plugin.ts                # Metadados do entrypoint global
│       ├── entry.ts(x)              # Único entrypoint compilado (zero dado de cliente)
│       ├── entry.test.ts(x)         # Testes do entrypoint
│       └── <unidade>/               # Opcional: unidades internas do plugin (EST-07)
├── fixtures/
│   └── <cliente-slug>/<pagina>/     # Capturas sanitizadas de páginas reais (evidência e testes)
└── tools/                           # Build, validação de metadados/slugs, inventário e gerador de trecho
```

- **Exceções:** arquivos de configuração na raiz exigidos pelas ferramentas adotadas (`package.json`, `tsconfig.json`, `eslint.config.ts`, `prettier.config.ts`, `vitest.config.ts`, `knip.ts`, `.gitignore`, `.gitattributes`, etc.).
- **Verificação:** garantida por `pnpm validate` (áreas, arquivos permitidos na raiz e composição das pastas de plugin).

> **Por quê:** pastas fechadas impedem rascunhos soltos na raiz, separam código compilável de bibliotecas internas e permitem que qualquer agente localize tudo em segundos.

---

### EST-02 · Direção estrita de dependências e superfície pública

Cada camada só importa as camadas autorizadas abaixo dela, sempre pela superfície pública (`index.ts`) quando vier de fora da área.

- **Grafo permitido:**
  - `src/core` → não importa nenhuma outra área interna.
  - `src/autodromo` e `src/ui` → podem importar `src/core`.
  - `src/plugins` → pode importar `src/core`, `src/autodromo` e `src/ui`.
  - `clients/<cliente>/<produto>/<slug>` → pode importar `src/*`, `clients/<cliente>/client.ts` e unidades da própria pasta do plugin (incluindo subpastas internas); **nunca** outro cliente nem outro plugin de cliente.
  - `globals/<escopo>/<slug>` → pode importar `src/*` e unidades da própria pasta do plugin (incluindo subpastas internas); **nunca** `clients/*` nem outro entrypoint.
  - `tools/` → pode importar `src/` e metadados; nenhuma área de `src/`, `clients/` ou `globals/` importa código executável de `tools/` (apenas `import type` em `client.ts` e `plugin.ts`, se o contrato morar em `tools/`).
- **Verificação:** garantida por `pnpm lint` (`genius/layer-boundaries`).

> **Por quê:** impedir acoplamento cruzado entre clientes garante que corrigir ou remover um plugin nunca quebre silenciosamente o site de outro cliente.

---

### EST-03 · Convenção de nomes e idiomas

Pastas e arquivos seguem `kebab-case` ASCII minúsculo (apenas `a-z`, `0-9` e `-`, sem acentos nem espaços), com idioma padronizado por destino.

- **Como aplicar:**
  - **Código e áreas técnicas (`src/`, `tools/`, identificadores, funções, tipos, interfaces):** inglês.
  - **Slugs de clientes (`clients/<cliente-slug>/`):** `kebab-case` ASCII minúsculo canônico (ex.: `grupo-toriba`, `geely-brasil`), sem prefixos ou abreviações concorrentes para o mesmo cliente.
  - **Slugs de plugins (`<acao-elemento-local>` em `clients/` e `globals/`):** `kebab-case` ASCII minúsculo em português no padrão `<verbo-infinitivo>-<elemento>-<local>` (ex.: `adicionar-carrossel-marcas`, `ocultar-cpf-formulario-novos`).
  - **Textos exibidos ao usuário, documentação (`ia/`, `docs/`, `README.md`) e mensagens de commit:** português do Brasil.
- **Exceções:** nomes impostos por ferramenta ou contrato externo (`AGENTS.md`, `CLAUDE.md`, `README.md`, chaves de API do Autódromo).
- **Verificação:** checagem automática de nomes + revisão independente.

> **Por quê:** slugs ASCII evitam URLs quebradas entre sistemas operacionais, e manter o padrão `<verbo-infinitivo>-<elemento>-<local>` em português alinha diretamente o vocabulário dos chamados do Genius à descoberta de plugins.

---

### EST-04 · Registro canônico de clientes e metadados de plugins

Todo cliente possui um único registro canônico (`clients/<cliente-slug>/client.ts`) e todo entrypoint possui metadados tipados (`plugin.ts`) validados automaticamente.

- **Como aplicar:**
  - `client.ts`: nome legível, domínios/canais conhecidos e produtos do Autódromo em uso; o slug da pasta é validado contra slugs existentes para bloquear duplicatas, erros de digitação, inversões ou variantes com/sem `grupo-`.
  - `plugin.ts`: chamado/ticket, descrição curta em pt-BR, produto do Autódromo (`ATD-03`), páginas-alvo, status (`active`, `draft`, `inactive`) e data/autor.
  - O repositório mantém um comando de inventário (`tools/`) que lê `client.ts` e `plugin.ts` para listar plugins por cliente, produto ou capacidade sem abrir cada código-fonte.
- **Verificação:** checagem de metadados e similaridade de slugs + checagem de tipos.

> **Por quê:** evita que um mesmo cliente ganhe múltiplas pastas (como ocorreu repetidamente no legado) e dá base determinística para inventário, build e geração do trecho de injeção.

---

### EST-05 · Reaproveitamento obrigatório e Regra de Dois

Antes de criar código novo, pesquise o que já existe. Solução necessária por mais de um plugin é promovida, nunca copiada.

- **Como aplicar:**
  - **Portão pré-criação:** antes de criar um plugin, confira:
    1. os scripts já carregados na página real do cliente;
    2. os plugins existentes em `clients/<cliente>/`;
    3. as capacidades registradas em `ia/mapa.md` (`src/` e `globals/`).
  - **1ª ocorrência:** implementa no entrypoint do cliente (`clients/<cliente>/<produto>/<slug>/`), isolando os dados do cliente em constantes no topo.
  - **2ª ocorrência** (mesmo cliente em outro produto ou segundo cliente com a mesma necessidade): promova o comportamento parametrizado para `src/plugins/<nome>/` (sem dado de cliente), atualize `ia/mapa.md` em 1 linha e transforme os entrypoints dos clientes em configurações finas que chamam o plugin compartilhado.
  - **Comportamento idêntico para toda uma marca ou produto do Autódromo (sem dado de cliente):** entra em `globals/marcas/<marca>/` ou `globals/produtos/<produto>/` e recebe 1 linha em `ia/mapa.md`.
- **Verificação:** revisão independente + checagem de `ia/mapa.md`.

> **Por quê:** a ausência de índice e de promoção sistemática foi a principal causa de centenas de scripts duplicados e divergentes no histórico do Genius.

---

### EST-06 · Escopo fechado do repositório

Este repositório nasce limpo e cobre exclusivamente código, testes, ferramentas de build/validação e governança dos plugins do Genius.

- **Explicitamente fora do escopo:**
  - copiar arquivos, convenções ou bibliotecas legadas de `autoforce/genius-plugins` (exemplos antigos servem apenas como descrição de requisito, reescrita do zero);
  - versionar mídia binária pesada de clientes (imagens de campanha, PDFs, vídeos) dentro deste repositório Git de código;
  - armazenar segredos, credenciais privadas, dados pessoais de leads ou anotações internas de chamados;
  - implementar plugins ou adaptadores especulativos antes de existir demanda real.
- **Verificação:** varredura de segredos + checagem de estrutura + revisão independente.

> **Por quê:** manter mídia pesada, legado e código no mesmo repositório inchou o histórico antigo para gigabytes e degradou o contexto dos agentes.

---

### EST-07 · Uma unidade por pasta

Cada unidade de código (módulo, componente, validador, schema, regra de lint, comando) mora em sua própria pasta, com a implementação em `index.ts(x)` e o teste colado em `index.test.ts(x)`. Arquivos soltos agrupados lado a lado dentro de uma mesma pasta são proibidos.

- **Quando se aplica:** `src/`, `tools/` e as unidades internas de plugins em `clients/` e `globals/`.
- **Como aplicar:**
  - Pasta de unidade contém apenas `index.ts(x)`, `index.test.ts(x)` e, se necessário, sub-unidades no mesmo padrão.
  - Pasta agrupadora contém apenas pastas de unidade; a camada de `src/` que exige superfície pública (`EST-02`) é ela própria uma unidade com `index.ts`.
  - Pasta de plugin (`clients/<cliente>/<produto>/<slug>/` e `globals/<produtos|marcas>/<escopo>/<slug>/`) mantém `plugin.ts`, `entry.ts(x)` e `entry.test.ts(x)` na raiz e pode ter subpastas de unidade internas, importáveis apenas pelo próprio plugin.
- **Exemplo:**

```text
tools/
└── metadata/                # Agrupador: contém apenas pastas de unidade
    ├── client-schema/
    │   ├── index.ts
    │   └── index.test.ts
    └── loader/
        ├── index.ts
        └── index.test.ts
```

- **Exceções:** arquivos de contrato com nome fixo (`client.ts`, `plugin.ts`, `entry.ts(x)`), configurações da raiz (`EST-01`), dados em `fixtures/` e `index.css` em unidades de `src/ui/` (folha de estilos do Tailwind).
- **Verificação:** garantida por `pnpm validate` (estrutura) e `pnpm lint` (`genius/layer-boundaries`); a granularidade de cada unidade passa por revisão independente.

> **Por quê:** uma pasta por unidade torna cada módulo localizável pelo nome, mantém o teste ao lado do código que ele cobre e impede pastas que crescem como depósito de arquivos soltos.
