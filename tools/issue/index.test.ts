import { describe, expect, it } from 'vitest';

import { formatIssues } from '@/tools/issue';

describe('formatIssues', () => {
  it('imprime um problema por linha com o caminho afetado', () => {
    expect(
      formatIssues([
        { message: 'Arquivo solto.', path: 'rascunho.ts' },
        { message: 'Sem plugin.ts.', path: 'clients/x/sd/y' },
      ]),
    ).toBe('✖ rascunho.ts: Arquivo solto.\n✖ clients/x/sd/y: Sem plugin.ts.');
  });

  it('devolve texto vazio sem problemas', () => {
    expect(formatIssues([])).toBe('');
  });
});
