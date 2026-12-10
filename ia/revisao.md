# Protocolo de Revisão e Convergência

Governa quando e como o orquestrador aciona o `revisor`, captura snapshots limpos entre ciclos, arbitra achados e contestações e evita oscilações em até 5 ciclos.

---

## 1. Pré-requisitos antes de acionar o Revisor

1. **Portão determinístico verde:** todas as checagens completas aplicáveis em `ia/fatos.md` precisam estar passando.
2. **Revisão do conjunto integrado:** faça uma revisão da entrega coesa após a integração, não micro-revisões fragmentadas a cada passo trivial. (Exceção: fundação ou adaptador de alto risco que uma fase seguinte vai consumir.)
3. **Instância sempre nova e neutra:** o `revisor` nunca herda o histórico do orquestrador nem o raciocínio do implementador.

---

## 2. Snapshot limpo entre ciclos (sem commits nem mutação do repositório)

Para isolar exatamente o que mudou entre um ciclo e o próximo **sem criar commits, sem stash e sem tocar `.git/index` nem o working tree**, capture um hash de árvore Git (`<tree-hash>`) usando um índice temporário fora do repositório — logo antes de enviar para correção (`<tree-anterior>`) e logo após o implementador finalizar (`<tree-atual>`):

**Bash / Zsh (Linux e macOS):**

```bash
tmp_idx="/tmp/pipeline-rev-$$"
rm -f "$tmp_idx"
GIT_INDEX_FILE="$tmp_idx" git add -A
tree_hash=$(GIT_INDEX_FILE="$tmp_idx" git write-tree)
rm -f "$tmp_idx"
echo "$tree_hash"
```

**PowerShell (Windows):**

```powershell
$tmpIdx = Join-Path $env:TEMP "pipeline-rev-$PID"
Remove-Item -Force -ErrorAction SilentlyContinue $tmpIdx
try {
  $env:GIT_INDEX_FILE = $tmpIdx
  git add -A
  $treeHash = git write-tree
  Write-Output $treeHash
} finally {
  Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue
  Remove-Item -Force -ErrorAction SilentlyContinue $tmpIdx
}
```

Nos Ciclos 2 a 5, o revisor inspeciona apenas o delta das correções via comando somente leitura:

```bash
git diff <tree-anterior> <tree-atual>
```

---

## 3. Pedido de revisão (handoff neutro)

Envie exclusivamente o modelo abaixo — **nunca** inclua delegações antigas, tentativas anteriores do implementador nem justificativas defensivas:

```markdown
Pedido de revisão · Ciclo <1 a 5>

Objetivo:
<o que o humano pediu, expresso como resultado verificável, e os sinais de risco presentes>

Critérios de aceitação:

- <critérios do pedido e implicações diretas>

Escolhas e evidências declaradas:

- <decisões relevantes tomadas em aberto, evidências conferidas do Autódromo e caminhos protegidos autorizados>

Base da mudança:
<Ciclo 1: referência da base inicial + arquivos modificados/novos>
<Ciclos 2 a 5: rode `git diff <tree-anterior> <tree-atual>` para inspecionar exclusivamente as correções>

Escopo de regras:

- <arquivos de ia/regras/ aplicáveis aos arquivos modificados>

Achados anteriores:

- <somente nos ciclos 2 a 5: lista dos achados bloqueantes pendentes do ciclo anterior>
```

---

## 4. Arbitragem de achados e contestações

Ao receber `Bloquear:`, o orquestrador arbitra com evidência — nunca repassando no piloto automático e nunca descartando por intuição:

1. **Descarte pelo orquestrador:** só permitido mediante **prova objetiva verificada** (leitura direta do código que comprova a garantia, teste que refuta o problema, documentação oficial da versão instalada ou enquadramento literal nas exclusões de `ia/revisor.md › 3. Protocolo anti-viés`). Na dúvida, envie ao implementador.
2. **Envio ao implementador:** envie apenas os achados procedentes com a evidência e a base, sem ditar a solução.
3. **Contestação fundamentada do implementador:** confira a prova diretamente na fonte citada. Se for sólida, aceite e remova o achado; se não sustentar a defesa, devolva apontando o ponto não refutado.
4. **Itens `De passagem:`:** confirme no código; sendo quebra grave fora do escopo, registre em `ia/pendencias.md` e leve como pergunta na entrega. Nunca bloqueia a entrega atual.

---

## 5. Limite de ciclos, triagem pós-ciclo 2 e corte de loop

O teto absoluto é de **5 ciclos de revisão** (`Inconclusivo:` não conta; repita uma vez com instância nova e, se persistir, reporte na entrega).

| Ciclo                | Escopo permitido do Revisor                                               | Controle                                         |
| :------------------- | :------------------------------------------------------------------------ | :----------------------------------------------- |
| **Ciclo 1**          | Auditoria completa da mudança                                             | Baseline de qualidade                            |
| **Ciclo 2**          | Somente bloqueios do Ciclo 1 + regressões no `git diff <tree-1> <tree-2>` | Proibido caçar defeito novo em código inalterado |
| **Gate pós-ciclo 2** | **Alerta obrigatório ao Orquestrador** antes do Ciclo 3                   | Triagem de causa raiz (seção 5.1)                |
| **Ciclos 3 a 5**     | Somente bloqueios pendentes + regressões no diff entre snapshots          | Convergência monotônica obrigatória (seção 5.2)  |

### 5.1 Triagem obrigatória após o Ciclo 2

Se não houver aprovação ao fim do Ciclo 2, interrompa o ritmo automático e diagnostique:

1. **Oscilação:** um ajuste está revertendo outro ou o mesmo problema retorna?
2. **Viés do revisor:** os bloqueios restantes carecem de quebra concreta ou regra clara?
3. **Ambiguidade ou conflito:** falta decisão do humano ou duas regras colidem?
4. **Subdimensionamento:** o executor atual precisa subir de nível?

- **Oscilação, conflito de regras ou ambiguidade de produto:** **pare imediatamente** e escale ao humano com diagnóstico objetivo — não queime os ciclos 3 a 5.
- **Causa técnica acionável:** avance para os ciclos 3–5 (subindo o executor se necessário) e **sinalize obrigatoriamente na entrega** quantos ciclos foram necessários e o motivo.

### 5.2 Convergência monotônica e corte de loop (Ciclos 3 a 5)

- A partir do Ciclo 3, o conjunto de bloqueios reais precisa **diminuir** a cada rodada.
- Se o mesmo achado permanecer aberto sem progresso por **2 ciclos consecutivos** ou o diff oscilar, interrompa antes do Ciclo 5 e entregue `Parcial.` com diagnóstico.
- Se restar bloqueio confirmado após o Ciclo 5, encerre sem tentar um 6º ciclo, registre em `ia/pendencias.md` e entregue `Parcial.` com causa raiz e recomendação.
