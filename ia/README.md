# Guia da Pipeline de Agentes · Genius

Esta pasta (`ia/`) define como agentes de IA planejam, implementam, testam, revisam e entregam customizações do time **Genius** para sites construídos na plataforma **Autódromo**.

## Como funciona no dia a dia

1. Você envia o pedido (chamado de cliente ou melhoria técnica) na sessão principal (**Orquestrador**).
2. Perguntas e explicações são respondidas diretamente, sem delegação.
3. Antes de criar qualquer plugin, o orquestrador verifica a página real do cliente (quando acessível), os plugins já existentes do cliente e o Mapa de Capacidades (`ia/mapa.md`) para evitar scripts duplicados.
4. O trabalho é delegado de forma sequencial ao menor nível de **Implementador** adequado (`executor-rapido`, `executor-padrao` ou `executor-avancado`), sem microgerenciar arquivos ou desenho interno.
5. O implementador pesquisa o código real, implementa respeitando o contrato com o Autódromo, escreve testes e valida no escopo.
6. O orquestrador executa o Diff Gate de protegidos, roda as checagens completas + build + validação prática e, havendo risco, aciona o **Revisor** independente (contexto limpo, protocolo anti-viés, até 5 ciclos com triagem obrigatória após o ciclo 2).
7. A entrega informa o que mudou, o trecho de injeção para o Autódromo (quando aplicável), caminhos protegidos alterados e o que foi verificado. Commits e publicações só acontecem quando você pedir.

## Onde encontrar cada coisa

| O que você procura                                                 | Onde está                                       |
| :----------------------------------------------------------------- | :---------------------------------------------- |
| Pré-requisitos, instalação e comandos operacionais                 | `README.md` na raiz                             |
| Contrato carregado em toda sessão                                  | `AGENTS.md` (importado por `CLAUDE.md`)         |
| Capacidades, módulos e plugins reutilizáveis existentes            | `ia/mapa.md`                                    |
| Estado da pipeline, checagens verificadas, protegidos e armadilhas | `ia/fatos.md`                                   |
| Regras técnicas e contrato com o Autódromo                         | `ia/regras/`                                    |
| Itens fora de escopo, propostas e dívidas aprovadas                | `ia/pendencias.md`                              |
| Decisões arquiteturais duradouras e análise inicial                | `docs/analise-e-decisoes.md` e `docs/decisoes/` |
| Configuração do Claude Code                                        | `.claude/`                                      |
| Histórico de mudanças e motivos                                    | `git log`                                       |

## Estrutura de `ia/`

```text
ia/
├── README.md          # Este guia humano
├── fluxo.md           # Ciclo do Orquestrador (do chamado ao plugin pronto)
├── implementador.md   # Contrato e autonomia do Implementador
├── revisor.md         # Contrato anti-viés do Revisor independente
├── revisao.md         # Protocolo de ciclos, snapshots e convergência
├── protecao.md        # Proteção sem fricção de caminhos sensíveis
├── manutencao.md      # Congelamento da pipeline e padrão de escrita
├── fatos.md           # Estado, checagens verificadas, protegidos e armadilhas
├── mapa.md            # Mapa de Capacidades macro (sem documentar código)
├── pendencias.md      # Pendências fora de escopo e propostas aguardando decisão
└── regras/
    ├── base.md        # Engenharia e TypeScript estrito
    ├── estrutura.md   # Pastas, nomes, registro de clientes e Regra de Dois
    ├── autodromo.md   # Contrato técnico com a plataforma Autódromo
    ├── visual.md      # Regras visuais, JSX, Tailwind/twMerge, ícones e acessibilidade
    └── qualidade.md   # Testes, checagens determinísticas, build e publicação
```

## Como evoluir a pipeline

- A pipeline é **congelada por padrão**: agentes não criam regras ou guias espontaneamente.
- Para criar uma regra duradoura, diga explicitamente (ex.: _"a partir de agora, sempre X"_).
- Quando um problema se repete, o orquestrador prioriza checagem automática antes de texto novo (`ia/manutencao.md`) e propõe a mudança para sua aprovação.
