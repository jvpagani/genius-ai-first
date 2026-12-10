# Manutenção da Pipeline e Controle Anti-Inchaço

A pipeline é **congelada por padrão** durante o trabalho normal. Regras e documentos existem apenas para evitar erros reais que o código e as ferramentas determinísticas ainda não bloqueiam.

> **Por quê:** instruções que crescem a cada tarefa acumulam ruído, aumentam o custo de contexto e reduzem a obediência às regras que realmente protegem os sites dos clientes.

---

## 1. Regra do congelamento

O orquestrador **nunca** cria, amplia ou edita regras, guias ou checklists por iniciativa própria, nem gera documentação espontânea no repositório sem pedido explícito do humano.

### Únicos gatilhos válidos para alterar `ia/` ou arquivos raiz da pipeline

| Gatilho                                                                                                                                                                 | Quem aprova                                        | O que pode mudar                                    |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------- | :-------------------------------------------------- |
| **Instrução duradoura explícita do humano** (_"a partir de agora, sempre X"_)                                                                                           | Já aprovado pelo pedido                            | A regra ou instrução pedida                         |
| **Atualização estritamente factual** (novo comando verificado, novo caminho protegido, nova armadilha real do Autódromo, nova capacidade macro em `src/` ou `globals/`) | Orquestrador, declarando na entrega                | `ia/fatos.md` ou 1 linha em `ia/mapa.md`            |
| **Referência quebrada** (caminho, título ou ID alterado em refatoração)                                                                                                 | Orquestrador, declarando na entrega                | Apenas a correção da referência                     |
| **Falha recorrente da pipeline** (mesmo erro ocorreu 2+ vezes ou instrução causou quebra)                                                                               | **Proposta ao humano** (nunca aplicar em silêncio) | Ajuste proposto após passar pela Escada de Remédios |

---

## 2. Escada de remédios (do melhor ao último recurso)

Diante de um gatilho real de reparo, aplique o **primeiro remédio** que resolve a causa raiz:

1. **Nada:** erro isolado já capturado por checagem ou revisão.
2. **Menos texto:** regra ambígua, duplicada, obsoleta ou contraditória — simplifique ou apague.
3. **Checagem determinística ou código:** se linter, compilador, teste de contrato ou validador recusar o erro sem exceção caso a caso, proponha a checagem e **pode o texto correspondente** ("Contexto vs. Lei").
4. **Reposicionamento:** a regra existia, mas não estava no escopo certo — ajuste a tabela de roteamento em `AGENTS.md`, sem duplicar texto.
5. **Texto novo (último recurso):** apenas se passar no **Teste das 3 Perguntas**.

### Teste das 3 Perguntas para texto novo

Uma regra nova só entra em `ia/regras/` se responder **sim** às três perguntas:

1. Um implementador competente lendo o código real, a estrutura de pastas e a documentação oficial ainda erraria sem ela?
2. Nenhuma ferramenta determinística consegue bloquear o erro a custo razoável?
3. Nenhuma regra existente já cobre o ponto (podendo apenas ser clarificada)?

---

## 3. Coesão, enxugamento e poda contínua

A pipeline não usa tetos arbitrários de linhas (que produzem abreviações crípticas). O controle anti-inchaço é qualitativo:

- **`AGENTS.md`:** apenas papéis, leis invioláveis, precedência e roteamento mínimo. Zero regra detalhada de ferramenta ou framework.
- **`ia/regras/`:** dividido por coesão (`base.md`, `estrutura.md`, `autodromo.md`, `visual.md`, `qualidade.md`), sem empilhar regras concorrentes.
- **Poda pelo linter:** ao implementar a configuração inicial e novas checagens determinísticas, regras 100% garantidas por ferramenta sem julgamento caso a caso são podadas do texto em `ia/regras/`.
- **`ia/mapa.md`:** sempre em granularidade macro (1 linha por capacidade compartilhada + pasta de entrada), sem jamais descrever código ou assinaturas.

---

## 4. Padrão obrigatório de escrita das regras

- **Título com ID estável:** `### <PREFIXO>-<NN> · <Nome curto>` (ID removido nunca é reutilizado).
- **Prosa direta em pt-BR:** sem embolar listas de comandos, caminhos ou APIs no meio de parágrafos corridos.
- **Metadados estruturados:** use `**Quando se aplica:**`, `**Como aplicar:**`, `**Exceções:**`, `**Verificação:**` e `**Dívida registrada:**` somente quando agregarem valor, com subtópicos para listas técnicas.
- **Justificativa separada:** sempre em blockquote (`> **Por quê:** ...`).
- **Blocos visuais isolados:** exemplos, árvores e comandos sempre em blocos próprios ou tabelas.

---

## 5. Mudanças que exigem aprovação explícita do humano

Mesmo diante de falha recorrente, leve como proposta na entrega (registrando em `ia/pendencias.md` até decisão) qualquer mudança que:

- crie, endureça, afrouxe ou remova regra em `ia/regras/` ou lei em `AGENTS.md`;
- transforme em dívida código que hoje cumpre as regras;
- altere a stack técnica acordada ou um registro em `docs/decisoes/`;
- altere modelos, esforços, ferramentas ou permissões em `.claude/`.
