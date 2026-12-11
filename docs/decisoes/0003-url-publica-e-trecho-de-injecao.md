# 0003 · URL pública dos bundles e trecho de injeção

- **Data:** 2026-12-10
- **Status:** Aceita (domínio pendente)

## Contexto

Cada entrypoint publicado vira uma tag `<script defer src>` colada no painel do Autódromo, e a URL passa a ser contrato público estável (`QUA-05`). O legado publica em `static.autoforce.com/plugins/` por sincronização da raiz com `--delete`, o que não pode colidir com o novo repositório. O domínio da CDN do Genius ainda não foi definido.

## Decisão

- **Caminho:** os bundles ficam sob o prefixo `/genius/`, espelhando a origem do entrypoint e sem hash no nome, para manter a URL estável.
- **Domínio:** em aberto. Nenhum domínio fica gravado no código. O gerador do trecho recebe a origem por configuração obrigatória e falha com mensagem clara quando ela não é informada.
- **Trecho de injeção (`QUA-06`):** gerado pelo CLI a partir de `plugin.ts` e do caminho canônico de saída, com comentário HTML de rastreio e a tag `<script defer src="..."></script>`.

## Alternativas descartadas e motivo

- **Reaproveitar `/plugins/` do legado:** risco de colisão de caminhos e de remoção pelo `aws s3 sync --delete` do repositório antigo.

## Consequências

- Ao definir o domínio, registre-o como origem padrão em configuração única e atualize este ADR (ou substitua-o).
- Deploy, CI e purge de cache ficam para etapa posterior.
