import { describe, expect, it } from 'vitest';

import { commitMessageGuide, commitTypes, validateCommitMessage } from '@/tools/commit-message';

const scissors = '# ------------------------ >8 ------------------------';

describe('validateCommitMessage', () => {
  it.each([
    'feat(pipeline): cria nova pipeline AI-first do Genius do zero',
    'fix: corrige seletor do formulário de novos',
    'chore!: remove suporte ao Node 20',
    'refactor(tools/cli)!: separa comandos em unidades',
    'docs(readme): atualiza pré-requisitos\n\nExplica a instalação em máquina nova.\n\nRefs: GEN-1',
    'test: cobre dupla execução\r\n\r\nCorpo com CRLF.\r\n',
    'feat: adiciona selo no rodapé\n\n# Please enter the commit message for your changes.\n# Lines starting with "#" will be ignored.\n',
    `fix: ajusta carrossel\n\n${scissors}\nNão modifique ou remova a linha acima.\ndiff --git a/x b/x\nlinha inválida. qualquer`,
    '\n\nstyle: aplica formatação\n\n',
    ...commitTypes.map((type) => `${type}: descrição válida`),
  ])('aceita %j', (message) => {
    expect(validateCommitMessage(message)).toStrictEqual([]);
  });

  it.each([
    "Merge branch 'main' into feat/nova-pipeline-ai-first",
    'Merge pull request #3 from jvpagani/fase-2',
    "Merge remote-tracking branch 'origin/main'",
    'Revert "feat: adiciona selo no rodapé"\n\nThis reverts commit 0123456789abcdef.',
    'Reapply "feat: adiciona selo no rodapé"',
    'fixup! feat: adiciona selo no rodapé',
    'squash! feat: adiciona selo no rodapé',
    'amend! feat: adiciona selo no rodapé\n\nfeat: adiciona selo no rodapé da home',
  ])('não bloqueia mensagem automática do Git %j', (message) => {
    expect(validateCommitMessage(message)).toStrictEqual([]);
  });

  it.each([
    ['', 'Mensagem de commit vazia.'],
    ['# só comentário\n', 'Mensagem de commit vazia.'],
    ['ajusta o carrossel', 'fora do formato'],
    ['feat adiciona carrossel', 'fora do formato'],
    ['feat(clientes adiciona carrossel', 'fora do formato'],
    ['feature: adiciona carrossel', 'Tipo "feature" inválido'],
    ['Feat: adiciona carrossel', 'Tipo "Feat" inválido'],
    ['feat(Clientes): adiciona carrossel', 'Escopo "Clientes" inválido'],
    ['feat(): adiciona carrossel', 'Escopo "" inválido'],
    ['feat(meus clientes): adiciona carrossel', 'Escopo "meus clientes" inválido'],
    ['feat:', 'Informe a descrição'],
    ['feat:   ', 'Informe a descrição'],
    ['feat:adiciona carrossel', 'exatamente um espaço'],
    ['feat:  adiciona carrossel', 'exatamente um espaço'],
    ['feat: adiciona carrossel.', 'ponto final'],
    [`feat: ${'x'.repeat(95)}`, 'o máximo é 100'],
    ['feat: adiciona carrossel\ncorpo colado', 'linha em branco'],
    ['merge: junta branches', 'Tipo "merge" inválido'],
    ['WIP', 'fora do formato'],
  ])('bloqueia %j', (message, expected) => {
    expect(validateCommitMessage(message).join('\n')).toContain(expected);
  });

  it('acumula todos os problemas do cabeçalho', () => {
    expect(validateCommitMessage('Feature(X):Ajusta.\ncorpo')).toHaveLength(5);
  });
});

describe('commitMessageGuide', () => {
  it('orienta formato, tipos e exemplo em pt-BR', () => {
    expect(commitMessageGuide).toContain('tipo(escopo opcional)!: descrição');
    expect(commitMessageGuide).toContain(commitTypes.join(', '));
    expect(commitMessageGuide).toContain('Exemplo: feat(clientes): adiciona');
  });
});
