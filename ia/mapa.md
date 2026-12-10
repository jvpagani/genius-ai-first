# Mapa de Capacidades

Índice macro do que já existe em código compartilhado (`src/` e `globals/`) para descoberta rápida antes de implementar.

**Regras invioláveis deste mapa:**

- **Formato fixo por item:** nome em negrito, propósito em 1 frase curta e pasta de entrada entre parênteses (`- **Nome** — propósito em 1 frase. (\`caminho/\`)`).
- **Granularidade macro:** 1 linha por capacidade reutilizável, adaptador, primitivo de UI, plugin promovido ou entrypoint global.
- **Zero documentação de código:** proibido listar assinaturas, parâmetros, tipos, fluxos internos ou arquivos internos.
- **Uso obrigatório:** consulte este mapa antes de criar qualquer módulo ou plugin para evitar duplicação; confirme sempre no código real da pasta indicada.
- **Manutenção mínima:** atualizado apenas pelo orquestrador quando uma capacidade macro nasce, muda de pasta raiz ou é removida.

> **Nota sobre clientes:** customizações específicas de clientes (`clients/<cliente>/`) não entram neste mapa para evitar crescimento ilimitado — são descobertas pela pasta do cliente, pela inspeção da página real e pelo comando de inventário (`EST-04`).

## Runtime base (`src/core/`)

Nenhuma capacidade implementada ainda.

## Adaptadores do Autódromo (`src/autodromo/`)

Nenhuma capacidade implementada ainda.

## Primitivos de interface (`src/ui/`)

- **Base de estilos e composição de classes** — tema Tailwind v4 com prefixo `tw:` e instância `twMerge` configurada para esse prefixo. (`src/ui/`)

## Plugins reutilizáveis (`src/plugins/`)

Nenhum plugin reutilizável promovido ainda.

## Entrypoints globais (`globals/`)

Nenhum entrypoint global implementado ainda.
