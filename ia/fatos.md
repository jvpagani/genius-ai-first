# Fatos Operacionais do Projeto

Guarda exclusivamente informações verificadas que os agentes precisam para operar e que não estão explícitas no código nem no `README.md`.

## Estado da pipeline

`em configuracao-inicial`

<!-- Altere para `em uso` somente após concluir a configuração inicial do repositório (toolchain, checagens determinísticas, testes, build e validação real de todos os comandos abaixo). -->

## Checagens obrigatórias

Nenhum comando executável foi configurado ainda. Ao concluir a configuração inicial, registre aqui **apenas comandos efetivamente executados e verificados**:

### Completas (portão final do Orquestrador)

```bash
# Preencher na configuração inicial com os comandos verificados, cobrindo:
# - formatação
# - lint (regras tipadas, ordenação, imports por alias, zero comentários)
# - verificação de tipos estrita
# - validação de metadados e similaridade de slugs de clientes
# - varredura de segredos e código morto
# - testes automatizados (unitários e DOM)
# - build incremental dos entrypoints declarados (+ compatibilidade Autódromo)
```

### Por escopo (usadas pelos implementadores durante a tarefa)

```bash
# Preencher na configuração inicial com comandos filtrados por pasta, arquivo ou entrypoint.
```

## Caminhos protegidos

Qualquer criação, alteração ou remoção nestes caminhos exige autorização explícita em `Protegidos autorizados` na delegação, Diff Gate, revisão independente e destaque obrigatório na entrega (`ia/protecao.md`):

```text
AGENTS.md
CLAUDE.md
GEMINI.md
.claude/**
.codex/**
.agents/**
.agent/**
ia/**
docs/decisoes/**
src/**
globals/**
tools/**
# Acrescentar na configuração inicial os caminhos reais criados na raiz:
# - manifestos de pacotes e lockfile (package.json, pnpm-lock.yaml, etc.)
# - configurações de compilador, lint, formato, testes, build e git hooks
# - workflows de CI/CD (.github/**)
```

## Armadilhas conhecidas

Registre aqui **apenas** armadilhas concretas verificadas que o código ou as ferramentas ainda não impedem sozinhas. Remova assim que virarem checagem automática ou deixarem de existir.

- **Validador de scripts do Autódromo Clássico:** ao salvar uma tag `<script src>` num canal do Autódromo Clássico, a plataforma baixa e processa o arquivo com `Uglifier.compile(conteúdo, harmony: true)` (`uglifier` 4.1.20 em `autodromo_eleanor`). Sintaxes não suportadas por essa versão (como `??`, `?.`) e determinados padrões (como o middleware `size` do `@floating-ui/dom`) fazem o Autódromo recusar o salvamento da tag. O build deve respeitar essa restrição (`ATD-06`) até confirmação de que ela não se aplica mais.
- **Preview do Autódromo altera o caminho da URL:** em ambientes de preview (`*.autodromo.app`), o `pathname` inicia com `/<slug-do-canal>/...`. Nunca compare `window.location.pathname` por igualdade exata; use sempre adaptador próprio em `src/autodromo/` (`ATD-03`).
- **Fim de linha no Windows (CRLF):** repositórios operados em Windows com `core.autocrlf=true` falham em checagens de formato se não houver `.gitattributes` fixando `eol=lf`. Garantir `.gitattributes` na configuração inicial.
