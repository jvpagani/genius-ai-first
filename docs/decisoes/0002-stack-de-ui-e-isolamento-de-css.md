# 0002 · Stack de UI e isolamento de CSS

- **Data:** 2026-12-10
- **Status:** Aceita (isolamento de CSS entre plugins alterado por 0005)

## Contexto

Plugins injetam interface em páginas do Autódromo que têm CSS próprio e podem receber outros plugins na mesma página. É preciso JSX com componentes acessíveis (`visual.md`), bundles IIFE leves e CSS que não colida com o canal nem entre plugins (`ATD-05`), sem Shadow DOM em formulários ou elementos observados por tracking.

## Decisão

- **Componentes:** Preact com JSX (`.tsx`).
- **Estilos:** Tailwind CSS v4 com prefixo `tw:` e `important`, CSS gerado por entrypoint a partir das classes que ele realmente usa e injetado pelo próprio bundle.
- **Composição de classes:** `tailwind-merge` com instância configurada via `extendTailwindMerge` para o prefixo (`VIS-07`), ordenação de classes pelo plugin oficial do Tailwind para Prettier.
- **Ícones:** `lucide-preact` (`VIS-08`).

## Alternativas descartadas e motivo

- **Preact + Shadow DOM:** isolamento total, mas proibido em formulários/tracking (`ATD-05`) e dificulta herdar fontes do canal.
- **DOM puro sem framework:** bundles mínimos, porém sem JSX nem o modelo de composição de `visual.md`.

## Consequências

- Primitivos headless (como Base UI) só entram após validação de compatibilidade com Preact, tamanho do bundle e `ATD-06`, com novo ADR.
- Toda classe utilitária em código de plugin usa o prefixo `tw:`.
