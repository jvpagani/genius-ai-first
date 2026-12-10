# Regras · Visual e Interface (Frontend)

Define o padrão visual, ergonômico, de composição JSX e de acessibilidade para interfaces criadas pelos plugins do **Genius** injetados em canais do **Autódromo**. Complementa o isolamento técnico de `ATD-05` e a compatibilidade de `ATD-06`.

---

### VIS-01 · Primitivos de interface acessíveis

Use sempre os primitivos acessíveis canônicos definidos em `src/ui/` (ou a biblioteca headless oficial acordada na configuração inicial, como Base UI, desde que compatível com `ATD-06`) para controles interativos — incluindo botões, diálogos, modais, menus, dropdowns, abas, accordions e seletores.

- **Como aplicar:**
  - Não reescreva gerenciamento de foco, navegação por teclado ou atributos ARIA manualmente por cliente quando já existir primitivo em `src/ui/`.
  - Antes de adotar qualquer biblioteca de primitivos ou posicionamento, valide o impacto no tamanho do bundle IIFE e a compatibilidade com o validador do Autódromo (`ATD-06`).
- **Verificação:** revisão independente e testes de acessibilidade em ambiente DOM.

> **Por quê:** padroniza teclado, foco e acessibilidade em todos os canais sem multiplicar implementações frágeis por cliente.

---

### VIS-02 · Animações integradas respeitando movimento reduzido

Priorize os mecanismos de transição dos próprios primitivos de `src/ui/` e transições CSS leves. Quando houver animação dedicada, preserve foco, ciclo de montagem/desmontagem e a preferência do usuário por movimento reduzido (`prefers-reduced-motion`).

- **Como aplicar:**
  - Evite adicionar bibliotecas pesadas de animação em plugins IIFE sem necessidade real e aprovação prévia (`AGENTS.md › Leis invioláveis`, item 3).
  - Desative ou simplifique movimentos quando `prefers-reduced-motion: reduce` estiver ativo.
- **Verificação:** revisão independente e validação visual.

> **Por quê:** protege usuários sensíveis a movimento, evita conflitos de ciclo de vida e mantém os bundles leves nos sites dos clientes.

---

### VIS-03 · Escala espacial em múltiplos de 4px

Toda medida fixa de layout, espaçamento, raio de borda e comprimento de sombra segue múltiplos de `4px`, com exceção da tipografia (`VIS-06`).

- **Exceções:**
  - Necessidade técnica pontual (como borda fina de `1px`) ou medida exata exigida pelo pedido ou manual de identidade da marca do cliente, declarada nas escolhas da entrega.
- **Verificação:** revisão independente.

> **Por quê:** mantém ritmo visual consistente entre plugins sem medidas arbitrárias espalhadas pelo código.

---

### VIS-04 · Opacidade em múltiplos de 10% e tempo em múltiplos de 250ms

Opacidades de cor seguem incrementos de `10%`. Durações e atrasos de transição, animação ou temporização visual seguem múltiplos de `250ms`, incluindo zero.

- **Como aplicar:**
  - Escala de opacidade: `0`, `0.1`, `0.2`, até `1`.
  - Escala de tempo: `0ms`, `250ms`, `500ms`, e assim por diante — sobrescrevendo padrões de bibliotecas quando divergirem.
- **Verificação:** revisão independente.

> **Por quê:** escalas fechadas de transparência e ritmo evitam variações imperceptíveis e mantêm coesão visual.

---

### VIS-05 · Espaçamento entre irmãos com `gap`

Separe elementos irmãos utilizando espaçamento do contêiner em vez de margens avulsas, reservando o preenchimento interno exclusivamente para o respiro do próprio bloco.

- **Como aplicar:**
  - **Entre irmãos:** use `gap` no contêiner flex ou grid.
  - **Respiro interno:** use `padding`.
  - **Evitar:** margens avulsas ou utilitários `space-*` para separar irmãos.
- **Exceções:**
  - Zerar margens herdadas do CSS nativo do Autódromo em elementos de texto (como `m-0` / `mb-0` em `<p>` ou títulos) para proteger o layout do plugin (`ATD-05`).
- **Verificação:** revisão independente.

> **Por quê:** `gap` deixa o espaçamento explícito no contêiner pai, sem colapso de margens nem efeitos colaterais ao reordenar ou ocultar filhos.

---

### VIS-06 · Tipografia centralizada no tema

Defina tamanhos, alturas de linha e pesos tipográficos nos tokens do tema do projeto. Evite sobrescritas locais avulsas de tamanho, altura de linha ou espaçamento entre letras.

- **Como aplicar:**
  - Utilize os tokens tipográficos e `tracking-*` definidos no tema.
- **Exceções:**
  - Valor tipográfico específico exigido pelo pedido ou pelo manual visual do cliente, declarado nas escolhas.
- **Verificação:** revisão independente.

> **Por quê:** concentra a hierarquia tipográfica em um único lugar e evita inconsistências entre componentes.

---

### VIS-07 · Classes Tailwind inline compostas com `twMerge`

Quando Tailwind CSS estiver adotado, mantenha as classes utilitárias inline no próprio elemento seguindo a ordem oficial do Tailwind e combine classes condicionais ou recebidas por prop exclusivamente com `tailwind-merge` (`twMerge`).

- **Como aplicar:**
  - **Preferir:** `twMerge` inline no `className`, sempre com nomes completos de classe nos ramos condicionais (respeitando o prefixo de isolamento adotado em `ATD-05`, quando houver).
  - **Evitar:**
    - constantes ou mapas de classes declarados antes do componente e variáveis locais intermediárias de `className` antes do `return`;
    - concatenação manual com template literals, operador `+` ou `.join()`;
    - montagem dinâmica de nomes parciais de classe (como `` `bg-${color}` ``), que impede o scanner estático do Tailwind de gerar o estilo.
  - **Prefixo ou tokens customizados:** quando o tema em CSS usar prefixo (ex.: `tw:`) ou tokens fora das escalas padrão, centralize uma instância configurada com `extendTailwindMerge` em `src/ui/` (ou `src/core/`) para garantir resolução real de conflitos e registre-a no plugin oficial de ordenação, se ativo.
- **Exceções:**
  - Primitivo em `src/ui/` com múltiplas dimensões simultâneas de variantes em que o uso inline prejudique a leitura — avalie com o humano uma estratégia dedicada antes de espalhar constantes soltas.
- **Verificação:** plugin oficial de ordenação Tailwind e revisão independente.

> **Por quê:** preserva localidade visual junto ao elemento, ordenação automática, detecção estática pelo scanner do Tailwind e resolução previsível de conflitos entre utilitárias.

```tsx
<button
  className={twMerge(
    'flex items-center justify-center gap-2 rounded-lg px-4 py-2',
    variant === 'primary' && 'bg-primary text-primary-foreground',
    variant === 'secondary' && 'border border-border bg-surface text-foreground',
    isDisabled && 'opacity-50',
    className,
  )}
/>
```

---

### VIS-08 · Ícones exclusivos do Lucide

Ícones da interface vêm exclusivamente do Lucide (`lucide-react` ou equivalente oficial compatível com a stack de UI adotada). Não redesenhe ícones comuns em SVG manual nem introduza uma segunda biblioteca de ícones quando o Lucide já oferece equivalente.

- **Exceções:**
  - Logotipos de montadoras, concessionárias, marcas parceiras e ilustrações exclusivas fornecidas para o cliente.
- **Verificação:** revisão independente.

> **Por quê:** mantém linguagem visual e espessura de traço uniformes e impede duplicação de bibliotecas de ícones nos bundles.

---

### VIS-09 · Comunicação em português do Brasil e estado nunca só por cor

Todo texto exibido ao usuário ou exposto a tecnologias assistivas segue português do Brasil (`EST-03`), e todo estado visual da interface é comunicável por pelo menos um sinal complementar além da cor.

- **Quando se aplica:**
  - Textos visíveis e de acessibilidade: rótulos, placeholders, validações, erros, títulos, `alt` e `aria-label`.
  - Estados visuais: ativo, selecionado, desabilitado, erro, sucesso e alerta (sempre combinando cor com ícone, rótulo, marcador, borda ou peso tipográfico).
- **Exceções:**
  - Nomes próprios de modelos, versões ou slogans fornecidos exatamente pelo cliente entram como vieram.
- **Verificação:** testes de acessibilidade em ambiente DOM e revisão independente.

> **Por quê:** garante comunicação natural para o público brasileiro e acessibilidade real para pessoas com daltonismo ou leitores de tela.

---

### VIS-10 · Condicionais e marcação visual inline no JSX

Mantenha verificações condicionais de exibição e blocos de marcação diretamente inline no JSX onde produzem efeito, em vez de espalhar variáveis locais de fragmentos JSX, funções auxiliares de renderização ou flags descartáveis antes do `return`.

- **Como aplicar:**
  - **Preferir:**
    - renderização condicional inline com ternário explícito (`cond ? <Elemento /> : null`) ou expressão estritamente booleana no ponto exato de uso;
    - extração para subcomponente próprio quando a ramificação visual crescer, exigir `switch` entre múltiplos estados ou produzir ternários aninhados.
  - **Evitar:**
    - variáveis locais guardando marcação JSX de uso único antes do `return` (como `const footer = <Button ... />`);
    - funções internas de renderização dentro do componente (como `renderHeader()` ou `renderStatus()`);
    - flags booleanas descartáveis usadas uma única vez apenas para renomear uma condição simples;
    - curto-circuito com valores numéricos no JSX (`count && <Badge />`), que renderizam `"0"` no DOM.
- **Exceções:**
  - Retornos antecipados de guarda no topo do componente (como estado vazio ou ausência de dados obrigatórios).
  - Condição composta ou valor derivado reutilizado em múltiplos pontos do mesmo componente (por exemplo, `isSelected` usado em acessibilidade, ícone e estilo).
- **Verificação:** revisão independente.

> **Por quê:** manter cada condição colada ao elemento que controla facilita leitura imediata e reduz bugs de renderização no JSX.
