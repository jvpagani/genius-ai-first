# Registro de Decisões Arquiteturais (ADRs)

Esta pasta guarda decisões técnicas duradouras que o código sozinho não explica — como escolha de bundler, infraestrutura de CDN, estratégia de assets e evolução de compatibilidade com o Autódromo.

- **Quando criar um ADR:** apenas ao fechar uma decisão cara de desfazer ou estrutural acordada com o humano. Nunca crie ADRs espontaneamente para escolhas triviais.
- **Nomenclatura:** `NNNN-titulo-em-kebab-case.md` (ex.: `0001-bundler-e-compatibilidade-autodromo.md`).
- **Imutabilidade relativa:** se uma decisão mudar no futuro, marque a anterior como `Substituída por NNNN` em vez de apagar o histórico.

## Modelo curto

```markdown
# NNNN · <Título curto da decisão>

- **Data:** AAAA-MM-DD
- **Status:** Proposta | Aceita | Substituída por NNNN

## Contexto

<Qual problema real ou restrição do Genius/Autódromo motivou a decisão, em 2 a 4 linhas.>

## Decisão

<O que foi escolhido de forma objetiva.>

## Alternativas descartadas e motivo

- **<Alternativa>:** <por que não foi adotada.>

## Consequências

- <Impactos diretos em código, build, operação ou limites assumidos.>
```

## Índice

- [Análise inicial e decisões da pipeline](../analise-e-decisoes.md) — fundação da pipeline AI-first do Genius.
- [0001 · Bundler esbuild e validação de compatibilidade com o Autódromo](0001-bundler-e-compatibilidade-autodromo.md)
- [0002 · Stack de UI e isolamento de CSS](0002-stack-de-ui-e-isolamento-de-css.md)
- [0003 · URL pública dos bundles e trecho de injeção](0003-url-publica-e-trecho-de-injecao.md)
- [0004 · Rebaixamento de desestruturação após o esbuild](0004-rebaixamento-de-desestruturacao.md)
- [0005 · Prefixo de estilos exclusivo por plugin](0005-prefixo-de-estilos-por-plugin.md)
