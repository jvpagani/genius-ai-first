import { type InputOptions, transformAsync } from '@babel/core';
import destructuring from '@babel/plugin-transform-destructuring';
import { transform } from 'esbuild';

import { bundleOptions } from '@/tools/build/bundle';

const babelOptions = {
  babelrc: false,
  browserslistConfigFile: false,
  compact: true,
  configFile: false,
  highlightCode: false,
  sourceType: 'script',
} as const satisfies InputOptions;

const minifyOptions = {
  charset: bundleOptions.charset,
  legalComments: bundleOptions.legalComments,
  minify: true,
  supported: bundleOptions.supported,
  target: bundleOptions.target,
} as const;

export const destructuringFingerprint = JSON.stringify({
  babelOptions,
  minifyOptions,
  plugins: ['@babel/plugin-transform-destructuring'],
});

export const lowerDestructuring = async (code: string): Promise<string> => {
  const lowered = await transformAsync(code, { ...babelOptions, plugins: [destructuring] });

  if (typeof lowered?.code !== 'string') {
    throw new Error('O Babel não devolveu código ao rebaixar a desestruturação (ADR 0004).');
  }

  const wrapped = await transform(`(function(){${lowered.code}\n})();`, minifyOptions);

  return wrapped.code;
};
