import { extendTailwindMerge } from 'tailwind-merge';

declare const GENIUS_STYLE_PREFIX: string | undefined;

const prefix = typeof GENIUS_STYLE_PREFIX === 'undefined' ? 'tw' : GENIUS_STYLE_PREFIX;

export const twMerge = extendTailwindMerge({ prefix });
