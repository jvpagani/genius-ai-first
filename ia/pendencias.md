# Pendências Fora de Escopo

Nada listado aqui entra automaticamente em uma tarefa até que o humano peça ou o escopo do pedido cubra o assunto.

- **Entra aqui:** defeito grave confirmado fora do escopo (inclusive itens de `De passagem:` da revisão); proposta de mudança na pipeline aguardando decisão do humano; ponto de parada de entrega `Parcial.`; dívida técnica aprovada para migração posterior.
- **Não entra aqui:** defeito do trabalho atual (corrija antes de entregar); suspeita sem evidência; funcionalidade não pedida; item já registrado.
- **Sai daqui:** assim que for resolvido, recusado ou perder o objeto.

## Formato de entrada

```markdown
- `<caminho:linha>` ou <assunto> · <problema ou proposta com evidência objetiva> · <próximo passo sugerido>
```

## Itens em aberto

- `ia/regras/estrutura.md` (EST-07) · o texto diz que a pasta de unidade contém apenas `index.ts(x)` e teste, mas `pnpm validate` agora aceita `index.css` em unidades de `src/ui/` (folha de estilos do Tailwind) · aprovar o ajuste do texto da EST-07 para citar a exceção.
