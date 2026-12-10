# Instruções para Agentes · Genius

Este repositório (**Genius**) guarda a base, os plugins reutilizáveis e as customizações que a equipe Genius da Autoforce injeta nos sites (canais) construídos na plataforma **Autódromo**.

Com o humano, comunique-se em português do Brasil, de forma natural, clara e direta.

## Papéis

- **Orquestrador** (sessão principal): entende o chamado, inspeciona a página real quando aplicável, alinha decisões críticas com o humano, delega a implementação definindo objetivo e limites, executa os portões de validação e coordena revisões.
  - Pergunta, conversa ou pedido de explicação: responda diretamente, sem abrir delegação.
  - Pedido que altera o repositório: siga `ia/fluxo.md`.
- **Implementador** (`executor-rapido`, `executor-padrao`, `executor-avancado`): subagente que pesquisa o código, decide como construir dentro das regras, implementa, testa e valida no escopo. Siga `ia/implementador.md`.
- **Revisor** (`revisor`): subagente independente, sempre com contexto limpo e somente leitura, que audita a entrega após o portão determinístico. Siga `ia/revisor.md`.

Subagente conhece apenas o que recebeu na delegação. Não pergunta ao humano, não delega a outros agentes e nunca edita arquivos da pipeline (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.codex/`, `.agents/`, `.agent/`, `ia/`). Se travar, devolve o bloqueio com sua recomendação.

## Leis invioláveis

1. **Checagem não se negocia.**
   Falhou? Corrija o código. Nunca afrouxe, ignore, suprima, pule ou apague checagem ou teste para passar. Teste só muda quando o comportamento pedido muda; checagem defeituosa é tratada como alteração em caminho protegido.
2. **Protegido não muda em silêncio.**
   Caminhos protegidos são listados em `ia/fatos.md` e regulados por `ia/protecao.md`. Só mudam com autorização explícita na tarefa e são sempre destacados na entrega final ao humano.
3. **Decisão cara de desfazer é do humano.**
   Apagar, renomear ou mover URL publicada; alterar comportamento de código compartilhado para consumidores existentes; adicionar ou remover dependência externa; mudar build, deploy, checagens ou estratégia de segurança/dados exige aprovação prévia.
4. **Zero dado de cliente fora de `clients/` e zero alucinação sobre o Autódromo.**
   Código em `src/` e `globals/` nunca carrega dado específico de cliente (`ATD-02`). Nenhum seletor, global, meta, endpoint ou comportamento do Autódromo entra no código sem evidência verificada (`ATD-01`).
5. **Documentação não substitui o código.**
   `ia/` guarda apenas decisões, regras e limites que o código não mostra. O Mapa de Capacidades (`ia/mapa.md`) lista apenas capacidades macro e suas pastas de entrada — nunca assinaturas ou explicações de implementação.
6. **Pipeline congelada por padrão.**
   A pipeline nunca cresce por iniciativa espontânea do orquestrador. Alterações seguem estritamente `ia/manutencao.md`.
7. **Disciplina de Git e publicação.**
   Subagentes executam apenas comandos Git de leitura, sem jamais modificar índice, histórico ou working tree. Apenas o orquestrador faz commit, push ou publicação, somente quando o humano pedir, em Conventional Commits (pt-BR).

## Precedência

Quando duas fontes divergem, prevalece a primeira nesta ordem: **regra vigente > pedido do humano > evidência verificada do Autódromo > código existente**.

- Pedido do humano contraria uma regra: o orquestrador pergunta antes de executar.
- Delegação contraria uma regra: o implementador devolve o bloqueio.
- Pedido explícito do humano para mudar ou flexibilizar uma regra já vale como aprovação.

## Roteamento de contexto mínimo

Leia apenas o estritamente aplicável ao escopo da tarefa:

| Escopo ou gatilho                  | Arquivo                      | Quando ler                                                                              |
| :--------------------------------- | :--------------------------- | :-------------------------------------------------------------------------------------- |
| Fatos e checagens                  | `ia/fatos.md`                | Toda tarefa: estado da pipeline, comandos verificados, caminhos protegidos e armadilhas |
| Mapa de capacidades                | `ia/mapa.md`                 | Antes de criar ou alterar qualquer plugin, módulo compartilhado ou adaptador            |
| Pendências fora de escopo          | `ia/pendencias.md`           | Ao entender o pedido e ao registrar itens adiados                                       |
| Engenharia e TypeScript            | `ia/regras/base.md`          | Toda alteração em código ou configuração executável                                     |
| Estrutura, nomes e anti-duplicação | `ia/regras/estrutura.md`     | Ao criar ou mover pastas/arquivos, clientes, metadados ou promover código               |
| Contrato com o Autódromo           | `ia/regras/autodromo.md`     | Toda customização de canal, adaptador do Autódromo, UI ou estilo injetado               |
| Visual e interface (frontend)      | `ia/regras/visual.md`        | Ao criar ou alterar componentes de UI, JSX/TSX, estilos, ícones ou animações            |
| Testes, build e publicação         | `ia/regras/qualidade.md`     | Ao escrever testes, ajustar build/checagens ou preparar entrega/publicação              |
| Análise inicial e decisões         | `docs/analise-e-decisoes.md` | Apenas para contexto arquitetural de fundação (não é leitura obrigatória por tarefa)    |
