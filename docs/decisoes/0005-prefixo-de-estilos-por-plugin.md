# 0005 · Prefixo de estilos exclusivo por plugin

- **Data:** 2026-12-28
- **Status:** Aceita (altera o isolamento de CSS da 0002)

## Contexto

Cada bundle injeta o próprio `<style>`, mas todos usavam os mesmos nomes: classes `tw:`, variáveis `--tw-*`, `@keyframes`, `@property` e camadas. Com dois plugins na página, o último `<style>` alterava os elementos do outro (`tw:p-2` de B anulava `tw:md:p-8` de A), e temas publicados em momentos diferentes se sobrescreviam, contrariando `ATD-05`.

## Decisão

- O autor continua escrevendo `tw:`. O build troca esse prefixo, no CSS e no JavaScript do bundle, por `tw-<hash>`, com 12 caracteres derivados do caminho da pasta do plugin.
- São renomeados classes, variáveis `--tw-*` (tema e internas), `@property`, `@keyframes` com suas referências em `animation` e nomes de `@layer`. O `twMerge` de `src/ui/` recebe o mesmo prefixo no build.
- No JavaScript, todo nome completo que tenha regra no CSS gerado é renomeado em qualquer string do bundle, inclusive em marcação, seletor (`.tw\:nome`) e `var(--tw-*)`. O build não tenta descobrir se a string é classe ou texto.
- O build falha quando o nome é parcial ou montado dinamicamente (inclusive em expressão regular), quando o CSS traz regra global não isolável (como `@font-face` ou seletor sem classe do plugin) e quando dois entrypoints do repositório recebem o mesmo prefixo.

## Alternativas descartadas e motivo

- **Shadow DOM:** proibido em formulários e tracking (`ATD-05`).
- **Raiz escopada ou `@scope`:** não cobre elementos inseridos em pontos diferentes da página nem classes aplicadas a elemento nativo sem marcação manual, que pode ser esquecida.
- **Mesmo CSS completo em todos os bundles:** ainda conflita entre versões diferentes do tema.
- **Inferir pelo destino se a string é classe ou texto:** qualquer erro de inferência deixa um elemento sem estilo em silêncio, em troca de proteger um texto que não ocorre em site de cliente.

## Consequências

- Mover ou renomear a pasta de um plugin muda o prefixo dele.
- Classe do canal e `tw:` podem ficar na mesma string, em qualquer posição.
- **Limites do isolamento:**
  - dois plugins que estilizam o mesmo elemento nativo com a mesma propriedade continuam disputando; vence o que carregou primeiro, pela ordem das camadas com `!important`;
  - elemento de um plugin dentro do elemento de outro herda cor, fonte e demais propriedades herdáveis, e enxerga os contêineres de `@container` do ancestral;
  - variantes arbitrárias que miram descendentes ou o documento (`tw:[&_p]:`, `tw:**:`) alcançam o que o autor selecionar;
  - nomes globais escolhidos pelo autor fora do prefixo (`tw:[--minha-cor:red]`, `view-transition-name`, `anchor-name`) não são renomeados;
  - o nome da animação lido em JavaScript (`event.animationName`) ou citado em `animation` inline não acompanha o prefixo.
- **Limites da análise do bundle:**
  - um nome como `tw:p-2`, se tiver regra gerada e for exibido como texto, aparece ao visitante com o prefixo do plugin; se o texto trouxer um nome parcial, como `tw:`, o build falha;
  - nome sem regra no CSS gerado (como `tw:inexistente`) não é alterado;
  - nome completo seguido de interpolação (`tw:flex${extra}`) é aceito como completo;
  - nome montado sem deixar trecho reconhecível (`['tw', 'flex'].join(':')`, `['tw:bg', 'red-500'].join('-')`) não é detectado e fica sem estilo.
