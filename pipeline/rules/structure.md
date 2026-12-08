# Estrutura

## STRUCT-1 Lugar fechado
- Porque: arquivo avulso na raiz ou fora da sua área vira rascunho esquecido, contexto falso e, no pior caso, algo publicado.
- Vale para: raiz, `src/`, `clients/`, `fixtures/` e `docs/`.
- Como:
  - `src/core`: runtime genérico; não conhece cliente, plataforma nem produto.
  - `src/ui`: componentes de interface genéricos.
  - `src/platform`: adaptadores tipados de detalhes de plataforma (PLAT-1).
  - `src/features`: soluções promovidas (CODE-6).
  - `clients/<cliente>/client.ts`: metadados do cliente. `clients/<cliente>/<script>/`: `entry.ts` ou `entry.tsx` (o único que vira bundle), `script.ts` (metadados), testes e partes só dele.
  - `fixtures/<cliente>/<página>/`: cópias sanitizadas de páginas reais, de cliente existente.
  - `tools/`: ferramentas do repositório. `docs/`: fatos de plataforma e catálogo.
  - Área, entrada de raiz ou tipo de arquivo novo é decisão do humano.
- Garantia: checagem de estrutura.

## STRUCT-2 Direção das dependências
- Porque: peça compartilhada que depende de cliente, ou script que depende de outro, quebra quem não foi tocado.
- Vale para: todo import.
- Como:
  - `core` não importa nada interno.
  - `ui` e `platform` usam `core`. `features` usa `core`, `ui` e `platform`.
  - Script usa `src`, a própria pasta e o `client.ts` do próprio cliente; nunca outro cliente nem outro script.
  - `tools` usa `src`; `src` nunca usa `tools`.
  - `script.ts` e `client.ts` importam de `tools` só tipos.
- Garantia: lint.

## STRUCT-3 Superfície pública
- Porque: o que uma área expõe é o contrato; o interior muda sem quebrar quem usa.
- Vale para: import de uma área de `src` feito de fora dela.
- Como: de fora, só `#core`, `#ui`, `#platform` e `#features`. `#<área>/…` só dentro da própria área.
- Garantia: lint.

## STRUCT-4 Metadados e slugs
- Porque: trecho de injeção, inventário e build partem dos metadados; valor inventado ou cliente duplicado se espalham por eles.
- Vale para: `client.ts`, `script.ts` e o slug de cada cliente.
- Como:
  - Metadados seguem o contrato de `tools/` e são validados.
  - Plataforma e produto vêm da lista única. Valor novo é adição à lista, com a demanda que o usa.
  - Slug de cliente único, sem outro parecido.
- Garantia: checagem de metadados e checagem de tipos.
