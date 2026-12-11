# 0004 · Rebaixamento de desestruturação após o esbuild

- **Data:** 2026-12-10
- **Status:** Aceita (complementa 0001)

## Contexto

O validador do Autódromo Clássico (`uglifier` 4.1.20 em `harmony: true`, reproduzido no build com `uglify-es` 3.3.10 e os padrões do gem: `collapse_vars: true`, `reduce_vars: false`, `ie8: true`) quebra com qualquer declaração por desestruturação (`let { b } = x`, `const [a, setA] = useState()`). O esbuild não rebaixa desestruturação, então o `tailwind-merge` e hooks do Preact desestruturados não passavam no build.

## Decisão

- Depois da compilação pelo esbuild e antes da validação ATD-06, cada bundle passa por uma etapa de Babel restrita a `@babel/plugin-transform-destructuring` (com `@babel/core`), ambos apenas como dependências de desenvolvimento.
- Nenhum outro plugin ou preset do Babel entra no build sem novo ADR.

## Alternativas descartadas e motivo

- **Proibir desestruturação por lint e remover o `tailwind-merge`:** contraria `VIS-07` e inviabiliza bibliotecas de terceiros que usam o padrão.
- **Confirmar primeiro em canal real:** adiaria a entrega; a reprodução com o motor e os padrões exatos do gem já basta como evidência.

## Consequências

- O código-fonte continua livre para usar desestruturação.
- A validação ATD-06 continua sendo a garantia final: a etapa do Babel não substitui a checagem.
- Se o Autódromo confirmar que o validador mudou, esta etapa pode ser removida com novo ADR.
