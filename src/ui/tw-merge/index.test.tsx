import { Check } from 'lucide-preact';
import { render } from 'preact';
import { describe, expect, it } from 'vitest';

import { twMerge } from '@/ui';

describe('twMerge', () => {
  it('resolve conflitos entre utilitárias com o prefixo tw:', () => {
    expect(twMerge('tw:px-2 tw:py-1', 'tw:px-4')).toBe('tw:py-1 tw:px-4');
    expect(twMerge('tw:hover:bg-red-500', 'tw:hover:bg-blue-500')).toBe('tw:hover:bg-blue-500');
  });

  it('não trata classes sem prefixo como utilitárias do Genius', () => {
    expect(twMerge('px-2', 'px-4')).toBe('px-2 px-4');
  });

  it('compõe classes condicionais em ícones do Lucide renderizados com Preact', () => {
    const root = document.createElement('div');

    render(<Check className={twMerge('tw:size-4 tw:text-current', 'tw:size-6')} />, root);

    const classes = root.querySelector('svg')?.getAttribute('class')?.split(' ') ?? [];
    expect(classes).toContain('tw:size-6');
    expect(classes).not.toContain('tw:size-4');
  });
});
