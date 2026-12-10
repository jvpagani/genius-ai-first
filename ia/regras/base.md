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

Todo código autoral é TypeScript estrito (`.ts`, ou `.tsx` quando houver JSX). Escapes que desligam ou contornam o verificador de tipos são proibidos.

- **Exceções:**
  - `as const` para inferência literal.
  - Estreitamento após validação real em tempo de execução ou _type guard_ verificado.
  - `@ts-expect-error` apenas com justificativa concreta de bug externo em biblioteca.
- **Verificação:** garantida por `pnpm check` (`tsc` estrito com `noUncheckedIndexedAccess` e `typescript-eslint`); a correção de cada _type guard_ e a justificativa de `@ts-expect-error` passam por revisão independente.

> **Por quê:** o compilador de tipos é a primeira barreira contra defeitos antes que um script chegue a centenas de canais.

---

### BAS-06 · Zero comentários em código autoral

Não escreva comentários em código autoral, nem diretivas inline de ferramenta, sem jamais afrouxar a configuração para contornar uma checagem.

- **Exceções:** `@ts-expect-error` com justificativa, nos termos de `BAS-05`.
- **Verificação:** garantida por `pnpm lint` (`genius/no-comments` com `noInlineConfig`).

> **Por quê:** comentários envelhecem sem verificação automática e competem com o código; rastreio de chamado mora em `plugin.ts`, no commit e no comentário HTML gerado para o Autódromo (`QUA-06`).

---

### BAS-07 · Imports obrigatórios por alias sem caminhos relativos

Toda importação interna usa o alias da camada definido em `tsconfig.json`, pela superfície pública de `EST-02`. Importações relativas são proibidas.

- **Verificação:** garantida por `pnpm lint` (`genius/no-relative-imports` e `genius/layer-boundaries`).

> **Por quê:** aliases tornam a origem de cada dependência inequívoca, facilitam auditoria de fronteiras e evitam retrabalho ao mover pastas.

---

### BAS-08 · Configurações em TypeScript e ordem alfabética

Configurações executáveis usam TypeScript com exportação padrão via constante tipada (exceto as que a ferramenta exige em JSON/YAML, como `tsconfig.json`, `package.json` e `lefthook.yml`). A ordem alfabética do Perfectionist vale sem exceção caso a caso.

- **Como aplicar:**
  - Quando a ordem tiver significado funcional ou visual (execução, inicialização, exibição ao usuário), expresse-a em estrutura que o linter não reordena: array (fora de `.includes()`) ou sequência de instruções. Nunca dependa da posição de chaves de objeto, membros de `Set`/`Map`, propriedades de tipo ou membros de união.
  - Cascata CSS e ordem de classes utilitárias seguem a ferramenta oficial da stack de UI quando ela for adotada.
- **Verificação:** ordem garantida por `pnpm lint` (Perfectionist `recommended-alphabetical`); formato das configurações por revisão independente.

> **Por quê:** configurações tipadas evitam erros silenciosos nas ferramentas e uma ordenação determinística, sem exceções manuais, elimina ruído nos diffs.
