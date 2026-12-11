# 0001 · Bundler esbuild e validação de compatibilidade com o Autódromo

- **Data:** 2026-12-10
- **Status:** Aceita

## Contexto

O build precisa compilar apenas entrypoints declarados (`clients/**/entry.ts(x)` e `globals/**/entry.ts(x)`) em IIFE autocontido, recompilar dependentes quando código compartilhado muda e falhar de forma dura (`QUA-04`). O time prioriza velocidade, sem estourar a memória dos runners do GitHub Actions à medida que o número de entrypoints cresce. O Autódromo Clássico recusa salvar tags `<script src>` cujo conteúdo o `Uglifier.compile(..., harmony: true)` (gem `uglifier` 4.1.20) não processa (`ATD-06`).

## Decisão

- **Bundler:** esbuild puro, com saída IIFE por entrypoint e alvo ES2017 com `??` e `?.` desligados.
- **Grafo de dependências:** derivado do metafile do próprio esbuild (imports reais), usado para invalidar e recompilar apenas os entrypoints afetados.
- **Memória:** compilação com concorrência limitada e configurável, de modo que o pico de memória não cresça com o total de entrypoints.
- **Validação ATD-06:** cada bundle gerado passa pelo `uglify-es` 3.3.x (motor embutido pelo `uglifier` 4.1.20 em modo `harmony`), como dependência apenas de desenvolvimento; recusa do motor é falha dura do build.

## Alternativas descartadas e motivo

- **Vite (Rolldown):** usado no legado, mas o modo biblioteca/IIFE por entrypoint é mais pesado em memória e tempo, e o grafo precisaria ser extraído à parte.
- **Validar só pelo alvo ES2017 e reparse:** não reproduz padrões específicos recusados pelo validador (como o middleware `size` do `@floating-ui/dom`).

## Consequências

- `uglify-es` é pacote sem manutenção ativa; fica restrito ao build e nunca entra no bundle. Se o Autódromo confirmar que o validador mudou, este ADR é substituído.
- Nenhum outro bundler ou transpilador entra no repositório sem novo ADR.
