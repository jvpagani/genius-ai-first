# Proteção de Caminhos Sensíveis

Substitui prompts interativos constantes (`Edit(...)` em `permissions.ask`) por **proteção sem fricção durante a execução e rigor absoluto na verificação**.

> **Por quê:** travar cada edição em configurações com prompts interativos gera fadiga de aprovação (o humano aprova no piloto automático) e ainda é facilmente contornado por comandos de shell — reduzindo a segurança real.

---

## 1. Separação por tipo de risco

| Categoria                              | Exemplos                                                                                   | Mecanismo                                                                                                                        |
| :------------------------------------- | :----------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| **Comando destrutivo ou irreversível** | `git push --force`, `git reset --hard`, `git clean -fd`                                    | Bloqueio duro em `.claude/settings.json` (`permissions.deny`)                                                                    |
| **Arquivos da pipeline**               | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.codex/`, `.agents/`, `.agent/`, `ia/` | Contrato estrito: subagentes nunca editam; orquestrador só altera via `ia/manutencao.md`                                         |
| **Caminhos protegidos do projeto**     | Manifestos/locks, configs de tipos/lint/build/testes, CI/CD, `src/`, `globals/`, `tools/`  | Lista declarativa em `ia/fatos.md` + autorização explícita na delegação + Diff Gate + Revisão independente + destaque na entrega |

---

## 2. Ciclo de proteção

1. **Inventário declarativo (`ia/fatos.md`):** mantém a lista enxuta de caminhos protegidos reais do repositório.
2. **Autorização antes de delegar:** quando a tarefa exige alterar um protegido, o orquestrador lista o caminho e o motivo em `Protegidos autorizados` na delegação. Se envolver decisão cara de desfazer (`AGENTS.md › Leis invioláveis`, item 3), pede aprovação do humano antes.
3. **Respeito durante a execução:** o implementador só altera protegidos autorizados; descobrindo necessidade adicional, devolve bloqueio. Se uma ferramenta/CLI tocar um protegido como efeito colateral, relata no retorno.
4. **Diff Gate obrigatório (Orquestrador):** ao conferir o retorno (`git status` + `git diff`), o orquestrador cruza todos os caminhos tocados com `ia/fatos.md › Caminhos protegidos`:
   - **Não autorizado:** bloqueia o aceite e exige reversão/correção.
   - **Autorizado:** confirma que nenhuma checagem ou garantia foi enfraquecida.
5. **Verificação independente (`revisor`):** toda alteração em caminho protegido dispara obrigatoriamente revisão independente (`ia/fluxo.md › 6. Portões de validação e revisão independente`).
6. **Destaque antes do commit:** toda alteração autorizada em protegido aparece destacada na entrega final com caminho e justificativa, e só entra no histórico quando o humano pedir o commit.

---

## 3. O que nunca configurar nas permissões

- **Nunca** adicione regras `Edit(...)` em `permissions.ask` para vigiar arquivos de configuração.
- **Nunca** afrouxe globalmente permissões ou contorne bloqueios destrutivos como atalho.
