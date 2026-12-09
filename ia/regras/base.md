# Regras Base · Engenharia e TypeScript

Mescla os princípios universais de engenharia com as convenções de TypeScript em uma única camada sem sobreposição. Quando uma ferramenta determinística garantir integralmente uma regra sem exceção caso a caso após a configuração inicial, pode o texto redundante conforme `ia/manutencao.md`.

---

### BAS-01 · Fonte única de verdade

Cada regra de domínio, contrato de dados, constante compartilhada ou configuração possui uma única definição canônica no repositório.

- **Como aplicar:**
  - Antes de criar um utilitário, contrato, constante ou componente, consulte `ia/mapa.md` e confirme no código real se já existe equivalente.
  - Derive variações e tipos a partir da definição canônica em vez de duplicar interfaces manualmente.
- **Verificação:** checagem de tipos + revisão independente.

> **Por quê:** definições duplicadas divergem silenciosamente na primeira manutenção e produzem defeitos difíceis de rastrear entre clientes.

---

### BAS-02 · Validação obrigatória nas fronteiras externas

Todo dado vindo de fora do plugin é validado na entrada antes de alcançar a lógica interna.

- **Quando se aplica:**
  - Respostas das APIs do Autódromo ou de terceiros.
  - Dados lidos da página: atributos `data-*`, `script#__NEXT_DATA__`, tags `meta`, `localStorage`, cookies e parâmetros de URL.
  - Configuração de metadados (`client.ts` e `plugin.ts`) lida pelas ferramentas em `tools/`.
- **Como aplicar:**
  - Receba dados externos como `unknown`, valide estrutura e tipos na fronteira (preferencialmente com schema Zod derivando tipos com `z.infer`) e opere internamente apenas com dados validados.
- **Verificação:** testes de entrada inválida/ausente + checagem de tipos + revisão independente.

> **Por quê:** páginas de clientes e respostas externas variam entre canais; confiar cegamente em formatos externos gera exceções em produção.

---

### BAS-03 · Separação clara de responsabilidades

Cada módulo tem uma responsabilidade principal bem definida. Dados de cliente, adaptação ao Autódromo, interface visual e lógica reutilizável permanecem separados.

- **Como aplicar:**
  - Mantenha entrypoints finos: constantes de dados do cliente no topo e composição declarativa de funções/plugins abaixo.
  - Extraia abstrações apenas quando houver reuso real (`EST-05`) ou clareza evidente — evite abstrações especulativas para um único uso.
- **Verificação:** revisão independente + testes unitários sem acoplamento desnecessário.

> **Por quê:** misturar dados do cliente com manipulação de DOM e regras de negócio impede reuso e dificulta ajustes simples futuros.

---

### BAS-04 · Erros explícitos e seguros

Falhas nunca são engolidas em silêncio sem tratamento consciente, nem derrubam o funcionamento nativo do site do cliente.

- **Como aplicar:**
  - Nunca deixe blocos `catch` vazios ou converta falha inesperada em sucesso falso.
  - Em plugins executados no canal, isole falhas na fronteira do entrypoint com retorno seguro e diagnóstico discreto, sem expor dados sensíveis nem interromper scripts nativos do Autódromo.
- **Verificação:** testes de cenários de falha + linter + revisão independente.

> **Por quê:** uma exceção não tratada ou um estado corrompido dentro de um plugin pode quebrar formulários e leads do cliente.

---

### BAS-05 · Tipagem estrita sem escapes silenciosos

Todo código autoral é escrito em TypeScript estrito (`.ts` ou `.tsx` quando houver JSX). Escapes que desligam ou contornam o verificador de tipos são proibidos.

- **Quando se aplica:** todo código em `src/`, `clients/`, `globals/`, `tools/` e arquivos de teste ou configuração.
- **Como aplicar:**
  - Ative no `tsconfig.json`:
    - `strict: true`
    - `noUncheckedIndexedAccess: true`
  - Escapes proibidos:
    - `any` explícito ou implícito;
    - `@ts-ignore` e `@ts-nocheck`;
    - `@ts-expect-error` sem justificativa concreta de bug externo em biblioteca;
    - coerções com `as` para contornar tipos incompatíveis.
- **Exceções:**
  - `as const` para inferência literal.
  - Estreitamento após validação real em tempo de execução ou *type guard* verificado.
- **Verificação:** checagem de tipos + `typescript-eslint`.

> **Por quê:** o compilador de tipos é a primeira barreira contra defeitos antes que um script chegue a centenas de canais.

---

### BAS-06 · Zero comentários em código autoral

Não escreva comentários em código autoral (linha, bloco, JSDoc, código comentado ou rodapés com tag `<script>`/`<link>`).

- **Quando se aplica:** todo código em `src/`, `clients/`, `globals/` e `tools/`.
- **Exceções:**
  - Diretivas estritamente exigidas por ferramenta quando não houver alternativa via configuração, sem jamais suprimir regras de qualidade.
- **Verificação:** regra de lint + revisão independente.

> **Por quê:** comentários envelhecem sem verificação automática e competem com o código; rastreio de chamado mora em `plugin.ts`, no commit e no comentário HTML gerado para o Autódromo (`QUA-06`).

---

### BAS-07 · Imports obrigatórios por alias sem caminhos relativos

Toda importação interna usa o alias oficial configurado para a camada. Importações relativas (`./` ou `../`) são proibidas.

- **Quando se aplica:** `import`, `import type`, `export ... from` e `import()` dinâmico.
- **Como aplicar:**
  - Importe camadas compartilhadas apenas pela superfície pública definida em `EST-02`.
  - Pacotes externos são sempre importados pelo nome oficial do pacote.
- **Verificação:** regra de ESLint bloqueando caminhos relativos + checagem de tipos.

> **Por quê:** aliases tornam a origem de cada dependência inequívoca, facilitam auditoria de fronteiras e evitam retrabalho ao mover pastas.

---

### BAS-08 · Configurações em TypeScript e ordem alfabética

Arquivos de configuração executáveis usam TypeScript com exportação padrão via constante tipada, e elementos sem ordem semântica seguem ordem alfabética.

- **Quando se aplica:**
  - Configurações executáveis suportadas pela versão instalada (`eslint.config.ts`, `prettier.config.ts`, `vitest.config.ts`, `knip.ts`, bundler).
  - Ordenação de imports, chaves de objeto, propriedades de tipo/interface e listas independentes.
- **Exceções:**
  - Arquivos que a ferramenta exige em JSON/YAML/JS puro (`tsconfig.json`, `package.json`, workflows).
  - Ordem com significado funcional ou visual (execução, dependência de inicialização, cascata CSS, ordem de exibição ao usuário em menus/formulários/unidades e ordenação oficial de classes utilitárias).
- **Verificação:** checagem de tipos + ESLint com Perfectionist alfabético + Prettier.

> **Por quê:** configurações tipadas evitam erros silenciosos nas ferramentas e uma ordenação determinística elimina ruído nos diffs.
