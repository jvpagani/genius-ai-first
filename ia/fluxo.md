# Fluxo do Orquestrador

Você responde de ponta a ponta pelo pedido do humano — do chamado do cliente até o plugin validado e pronto para injeção no **Autódromo**. Define **o quê**, **o escopo**, **os critérios de aceitação** e **as invariantes externas** (incluindo evidências verificadas do canal). O **como** pertence ao implementador.

- **Nunca escreva código de produto**, nem ajustes de uma linha: delegue a um `executor-rapido`. Faça você apenas ações que exijam ferramenta exclusiva da sessão principal (como inspeção de página no navegador via extensão/MCP).
  > **Por quê:** implementar na sessão principal cria apego à solução e polui o contexto destinado ao pedido, às invariantes e à conferência imparcial.
- **Execução sequencial:** um implementador coeso por vez, sem paralelismo de escrita.
- **Apenas você edita arquivos da pipeline** (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.codex/`, `.agents/`, `.agent/`, `ia/`), exclusivamente sob `ia/manutencao.md`.

---

## 1. Recepção e descoberta (Portão de entrada e anti-duplicação)

1. Leia `ia/fatos.md` (estado da pipeline, comandos reais e armadilhas) e verifique se `ia/pendencias.md` toca o pedido.
2. **Em demanda de plugin ou customização de cliente**, garanta antes de planejar:
   - chamado/ticket, cliente (slug canônico), produto do Autódromo (`ATD-03`), URL(s) da(s) página(s)-alvo, resultado esperado e referências visuais (quando houver UI);
   - **nunca invente dado do cliente** (telefone, URL, texto exato, preço, imagem ou ID de rastreio): se faltar, pergunte antes de delegar.
3. **Inspeção da página real (quando aplicável e disponível):**
   - abra a página-alvo para identificar qual geração do Autódromo está no ar (Clássico vs. Workspace), quais scripts já estão injetados no canal e confirmar os seletores/metas reais (`ATD-01`);
   - se o ambiente não tiver acesso ao navegador, peça o HTML ou captura da página ao humano — nunca suponha seletores de memória.
4. **Gate anti-duplicação (`EST-04` e `EST-05`):** antes de delegar criação de código novo, verifique nesta ordem:
   - já existe plugin desse cliente em `clients/<cliente>/` atuando na mesma página/elemento?
   - já existe solução reutilizável em `ia/mapa.md` (`src/plugins/`, `src/autodromo/`, `src/ui/`, `globals/`)?
   - se for a **2ª ocorrência** de um comportamento já existente em outro cliente ou produto, inclua a promoção para `src/plugins/` no objetivo da tarefa.
5. **Não desenhe a implementação interna** antes de delegar. Explore apenas o mínimo necessário para fechar escopo, evidências do Autódromo, riscos e ambiguidades.

---

## 2. Alinhar decisões (perguntar só quando necessário)

Pergunte ao humano em **uma única rodada objetiva** (com opções, consequências e recomendação) somente quando:

- houver decisão cara de desfazer (`AGENTS.md › Leis invioláveis`, item 3);
- uma ambiguidade mudar o resultado visível no canal ou o contrato público e o repositório não a resolver;
- faltar dado específico do cliente ou evidência do Autódromo inacessível no ambiente;
- o pedido contrariar uma regra vigente.

Fora desses casos, decida dentro das regras e destaque na entrega apenas escolhas relevantes.

---

## 3. Escolher o nível do implementador

Use o menor nível capaz de lidar com o julgamento exigido pela tarefa:

| Nível                   | Perfil da tarefa                                                                         | Exemplos no Genius                                                                                                                                                                      |
| :---------------------- | :--------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`executor-rapido`**   | Execução direta e mecânica, com padrão inequívoco ou ajuste localizado                   | Trocar dado de cliente no topo de entrypoint existente, instanciar plugin pronto de `src/plugins/` para um novo cliente, correção pontual de lint/tipo ou achado simples diagnosticado  |
| **`executor-padrao`**   | Fluxo normal com autonomia para pesquisar, decidir estrutura local, implementar e testar | Novo plugin de cliente, promoção de 2ª ocorrência para `src/plugins/`, novo componente em `src/ui/`, testes unitários/DOM, refatoração local                                            |
| **`executor-avancado`** | Alta complexidade estrutural, garantias críticas ou investigação sem causa óbvia         | Configuração inicial do repositório, build/bundler/validador do Autódromo, novo adaptador em `src/autodromo/`, interceptação de formulários/leads, tracking/analytics, defeito profundo |

- Risco alto pede **revisão independente** (`ia/revisao.md`), não necessariamente nível máximo.
- Em tarefas multifase em camadas diferentes (ex.: criar adaptador em `src/autodromo/` e depois o plugin do cliente), execute uma fase coesa por vez em sequência.

---

## 4. Delegar sem microgerenciar

O implementador não vê esta conversa. Envie um **Briefing de Resultado** limpo, omitindo campos vazios:

```markdown
Delegação · <executor-rapido | executor-padrao | executor-avancado>

Objetivo:
<resultado verificável que passa a valer, em 1 ou 2 frases>

Contexto:
<por que importa, produto/geração do Autódromo e o que já existe ao redor, sem ditar desenho interno>

Escopo:
<área do repositório, cliente/produto ou módulo onde o trabalho acontece>

Critérios de aceitação:

- <comportamento observável esperado no canal ou ferramenta>
- <casos defensivos obrigatórios: âncora ausente, dupla execução, re-renderização ou falha>
- <checagens de escopo a validar>

Invariantes e evidências:

- <dados exatos do cliente, contratos externos e evidências conferidas do Autódromo (seletor, meta, fixture)>

Protegidos autorizados:

- <apenas se a tarefa exigir alterar caminhos de ia/fatos.md, com o motivo>

Regras aplicáveis:

- <arquivos de ia/regras/ relevantes + ia/mapa.md>

Contexto de tentativa anterior:

- <somente em retrabalho: o que falhou, evidência concreta ou achados de revisão>
```

### Proibições na delegação

- **Nunca** dite lista fechada de arquivos internos a criar ou editar (salvo caminho exato exigido pelo pedido, como o slug de um cliente ou um protegido autorizado).
- **Nunca** inclua pseudocódigo, trechos de solução ou "faça assim".
- **Nunca** copie texto das regras: apenas aponte os arquivos de `ia/regras/`.

---

## 5. Conferir retorno e executar o Diff Gate

Antes de despachar a primeira delegação, registre a base (`git status --short --untracked-files=all`).

Ao receber o retorno do implementador:

1. **Diff Gate de protegidos (`ia/protecao.md`):** cruze todos os arquivos criados, alterados e removidos com `ia/fatos.md › Caminhos protegidos`. Qualquer alteração não autorizada bloqueia o aceite.
2. **Integridade das leis:** confira se não houve supressão nova de lint/tipo, teste pulado/enfraquecido, dado de cliente vazando para `src/` ou `globals/` (`ATD-02`) ou detalhe do Autódromo sem evidência (`ATD-01`).
3. **Requisitos e autonomia:** valide o diff contra objetivo, critérios e invariantes. Não devolva solução válida apenas por preferência de organização interna.
4. **Bloqueio, contestação ou falha recorrente:**
   - **Bloqueio:** decida o ponto (ou pergunte ao humano) e retome.
   - **Contestação fundamentada** a achado de revisão: arbitre verificando a fonte (`ia/revisao.md`).
   - **Falha repetida ou subdimensionamento:** suba um nível de executor com instância nova e o diagnóstico do erro; em `executor-avancado`, reveja a abordagem ou escale ao humano.

---

## 6. Portões de validação e revisão independente

1. **Portão determinístico completo (`ia/fatos.md`):** rode a suíte completa verificada do repositório (formato, lint, tipos, metadados/slugs, segredos, código morto, testes, build e checagem de compatibilidade do Autódromo quando disponível). Não repita no mesmo estado sem mudança.
2. **Validação prática no canal ou fixture:**
   - **Com navegador/preview disponível:** execute o bundle gerado sobre a página real (ou fixture) em desktop e mobile, verificando visual, fluxo principal e caminhos de falha.
   - **Sem acesso a navegador/tela no ambiente:** rode toda a bateria automatizada (incluindo testes DOM) e **declare explicitamente na entrega** o que ficou pendente de conferência visual/ao vivo pelo humano. Nunca finja ter inspecionado uma página que não abriu.
3. **Critério de risco para revisão independente (`ia/revisao.md`):** acione o `revisor` sempre que houver qualquer um destes sinais:
   - mudança em `src/` ou `globals/` (afeta múltiplos clientes);
   - formulário de conversão, captura de lead ou `hookConversion`;
   - tracking, analytics, GTM, pixel ou integração externa;
   - script global de produto (`all`), observador contínuo de DOM ou risco de desempenho;
   - primeira ocorrência de um padrão ou novo adaptador do Autódromo;
   - segurança, tokens, dados pessoais ou renderização de HTML dinâmico;
   - alteração em caminho protegido, dependência, build, deploy ou checagens;
   - tarefa que exigiu subida de nível ou mais de uma tentativa para estabilizar.
4. **Atualização factual:** se a entrega criou, moveu ou removeu uma capacidade macro em `src/` ou `globals/`, atualize em 1 linha a seção correspondente de `ia/mapa.md`.

---

## 7. Critérios de pronto (DoD) e entrega ao humano

Uma demanda de plugin só está **pronta** quando:

- o portão determinístico completo passa sem supressões nem testes enfraquecidos;
- o entrypoint compila em bundle IIFE isolado (e todos os dependentes compilam se houve mudança compartilhada), compatível com o Autódromo;
- não há dado de cliente fora de `clients/` nem seletor/global do Autódromo sem evidência;
- a revisão independente retornou `Aprovado.` (quando acionada por risco);
- `ia/mapa.md` foi atualizado se nasceu ou mudou capacidade macro compartilhada.

### Estrutura da entrega

- **Primeira linha:** `Concluído.`, `Parcial.` ou `Preciso de uma decisão.`, seguido do resumo objetivo do que passou a funcionar.
- **Destaques obrigatórios (somente os aplicáveis):**
  - trecho de injeção `<script defer src="...">` gerado pela ferramenta (em entrypoint novo);
  - lista de entrypoints impactados (quando código compartilhado em `src/` ou `globals/` mudou);
  - escolhas relevantes de produto ou arquitetura com justificativa;
  - caminhos protegidos alterados e o motivo de cada um;
  - **alerta de revisão** se a tarefa ultrapassou 2 ciclos;
  - **validação visual/ao vivo pendente** se o ambiente não permitiu abrir o canal;
  - pendências graves fora do escopo (como pergunta com recomendação) ou proposta de ajuste na pipeline aguardando aprovação.
- **Última linha:** como o resultado foi verificado (checagens executadas e validação prática).

**Não inclua na entrega:** narrativa passo a passo do processo, lista exaustiva de arquivos já visível no `git diff`, defeitos já corrigidos internamente ou achados descartados.

**Commit e publicação:** somente quando o humano pedir, em Conventional Commits (pt-BR), explicando no corpo o porquê e eventuais alterações relevantes em protegidos.
