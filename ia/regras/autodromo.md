# Regras de Contrato com o Autódromo

Define como plugins e adaptadores do **Genius** interagem com os sites (canais) construídos na plataforma **Autódromo** sem quebrar páginas em produção, formulários de conversão ou tracking.

---

### ATD-01 · Conhecimento do Autódromo somente com evidência

Nenhum seletor CSS, global de `window`, tag `meta`, atributo `data-*`, campo de `script#__NEXT_DATA__`, rota ou endpoint do Autódromo entra no código por suposição ou memória.

- **Quando se aplica:** qualquer código em `src/autodromo/`, `src/plugins/`, `clients/` e `globals/`.
- **Como aplicar:**
  - Use apenas contratos confirmados por uma destas fontes:
    - inspeção da página real do canal do cliente;
    - captura sanitizada existente em `fixtures/<cliente>/<pagina>/`;
    - adaptador já existente e testado em `src/autodromo/`;
    - confirmação explícita do humano / time de Produto.
  - Se faltar evidência, **pare e solicite** a inspeção ou captura antes de implementar.
- **Verificação:** revisão independente + testes contra fixtures reais.

> **Por quê:** seletores e estruturas do Autódromo variam entre gerações, layouts (`channel_pack`) e produtos; alucinar um seletor ou campo gera perda silenciosa de leads.

---

### ATD-02 · Zero dado de cliente em código compartilhado ou global

Arquivos em `src/` e `globals/` jamais contêm informação específica de um cliente.

- **O que é dado de cliente:**
  - nome da concessionária/grupo, domínio ou URL específica do cliente;
  - telefone, WhatsApp, e-mail, endereço, horário ou lista de unidades;
  - ID de canal, ID de unidade, token de API ou ID de rastreio (GTM, GA, Pixel) de um cliente;
  - URL de asset específico de um cliente.
- **Como aplicar:**
  - Todo dado de cliente mora em constantes tipadas no topo do entrypoint em `clients/<cliente>/` e é passado por parâmetro para plugins de `src/plugins/`.
  - Dados já expostos pela própria página (como canal, marca, modelo, unidade atual ou atributos `data-*` de formulários) são lidos via `src/autodromo/`.
  - Nunca ramifique comportamento por `location.hostname` de cliente dentro de `src/` ou `globals/`.
- **Exceções:** dados públicos de montadora/marca (em `globals/marcas/<marca>/`) ou da própria plataforma Autódromo (como o domínio de preview `autodromo.app` e a API `api.autodromo.app`).
- **Verificação:** revisão independente (e checagem estática quando aplicável).

> **Por quê:** código compartilhado roda em dezenas ou centenas de canais; um dado de cliente vazado aparece no site errado e transforma qualquer ajuste simples em alteração de alto risco.

---

### ATD-03 · Produtos oficiais e gerações do Autódromo

Todo plugin identifica explicitamente o produto do Autódromo onde atua e respeita as diferenças entre as gerações da plataforma.

- **Códigos oficiais de produto (lista única):**

| Código | Produto do Autódromo         |
| :----- | :--------------------------- |
| `sd`   | Showroom Digital             |
| `ws`   | Workspace                    |
| `ps`   | Portal de Seminovos          |
| `pg`   | Portal de Grupo              |
| `pm`   | Portal de Marcas             |
| `lp`   | Landing Page                 |
| `pa`   | Portal de Assinatura         |
| `pc`   | Portal de Consórcios         |
| `lm`   | Showroom Multimarcas         |
| `ts`   | Turbo Store                  |
| `blog` | Blog                         |
| `all`  | Todos os produtos do cliente |

- **Gerações observadas no Autódromo (acessadas exclusivamente via `src/autodromo/`):**
  - **Autódromo Clássico:** expõe metadados em tags `<meta>` (`auto_api_channel`, `auto_api_token`, `channel_pack`, `auto_layer_*`), configurações em atributos `data-*`, componentes e hooks em `window` e APIs em `api.autodromo.app`.
  - **Workspace (`ws`):** aplicações Next.js que expõem dados estruturados em `script#__NEXT_DATA__`.
- **Compatibilidade com preview:** nunca compare `window.location.pathname` por igualdade exata nem monte links internos ignorando o prefixo de canal em `*.autodromo.app`; use os utilitários de rota em `src/autodromo/`.
- **Verificação:** checagem de metadados (`plugin.ts`) + revisão independente.

> **Por quê:** usar códigos inconsistentes fragmenta o repositório, e ignorar o prefixo de preview quebra a validação antes da publicação.

---

### ATD-04 · Ciclo de vida defensivo e idempotente na página

Todo plugin assume que pode carregar antes ou depois do DOM, rodar em páginas sem o elemento-alvo, ser executado mais de uma vez ou ter seu alvo re-renderizado pelo Autódromo.

- **Como aplicar:**
  - Entrypoints iniciam o trabalho por meio de um agendador único de ciclo de vida em `src/core/` (equivalente a aguardar o carregamento seguro da página sem competir com o carregamento inicial).
  - Módulos em `src/` nunca auto-executam nem registram listeners globais ao serem importados; exportam funções puras ou de montagem chamadas pelo entrypoint.
  - Retorne cedo sem erro quando a página não corresponder ao alvo ou o elemento âncora não existir.
  - Garanta idempotência (ex.: marcador explícito no contêiner montado ou desconexão limpa) para que dupla execução não duplique elementos nem listeners.
  - Quando atuar sobre elementos que o Autódromo re-renderiza dinamicamente, use o mecanismo único de observação de `src/core/` com critério de parada/limpeza.
  - Ao alterar campos de formulários React do Autódromo, use o adaptador de disparo de eventos nativos em `src/autodromo/` (nunca atribua `.value` diretamente).
- **Verificação:** testes DOM cobrindo âncora ausente, dupla execução e re-renderização (`QUA-02`) + revisão independente.

> **Por quê:** o mesmo `<script>` frequentemente carrega em todas as páginas do canal e convive com re-renderizações assíncronas do Autódromo.

---

### ATD-05 · Isolamento de JS, CSS e integridade de conversão

Um plugin nunca polui o escopo global do site, nunca vaza CSS para elementos alheios e nunca quebra o fluxo nativo de conversão ou tracking do Autódromo.

- **Como aplicar:**
  - **JavaScript:** todo entrypoint gera um bundle IIFE autocontido sem criar variáveis globais imprevistas em `window`.
  - **Estilos:** todo elemento visual criado pelo plugin usa isolamento de CSS definido na configuração inicial (ex.: classes utilitárias prefixadas ou raiz escopada) para não colidir com o CSS do Autódromo nem com outros plugins na mesma página.
  - **Interface recriada:** ao adaptar ou reproduzir layout existente, recrie com os componentes e classes do projeto — nunca copie HTML cru da página de origem.
  - **Formulários e tracking:** priorize os formulários nativos do Autódromo (via wrappers tipados em `src/autodromo/`) para preservar captação de leads e eventos; nunca isole em Shadow DOM formulários ou elementos observados por tracking de terceiros; nunca injete HTML montado com dados não confiáveis.
- **Verificação:** testes DOM + inspeção de bundle + revisão independente.

> **Por quê:** colisões de CSS quebram o layout do cliente e quebrar formulários ou eventos de conversão causa prejuízo imediato de negócio.

---

### ATD-06 · Compatibilidade com o validador de scripts do Autódromo

Todo bundle destinado a canais sujeitos ao validador do Autódromo deve compilar sem sintaxe ou padrões recusados pela plataforma ao salvar a tag `<script src>`.

- **Contexto conhecido (`ia/fatos.md › Armadilhas conhecidas`):** o Autódromo Clássico valida `<script src>` com `uglifier` 4.1.20 (`harmony: true`), que rejeita sintaxes como `??` e `?.` e padrões específicos de bibliotecas (como o middleware `size` do `@floating-ui/dom`).
- **Como aplicar:**
  - Mantenha no bundler o alvo de transpilação compatível com essa restrição (ex.: ES2017 com `nullish-coalescing` e `optional-chain` desabilitados) até confirmação oficial em contrário registrada em `docs/decisoes/`.
  - Ao adotar bibliotecas de posicionamento ou UI em `src/ui/`, valide o bundle gerado antes de aprovar a dependência.
- **Verificação:** configuração do bundler + checagem de compatibilidade do bundle na suíte de build.

> **Por quê:** descobrir que o Autódromo recusa salvar o script somente na hora da entrega gera retrabalho e atraso no chamado.
