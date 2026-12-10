import type { Config } from 'prettier';
import type { PluginOptions } from 'prettier-plugin-tailwindcss';

const config: Config & PluginOptions = {
  endOfLine: 'lf',
  plugins: ['prettier-plugin-tailwindcss'],
  printWidth: 100,
  singleQuote: true,
  tailwindFunctions: ['twMerge'],
  tailwindStylesheet: './src/ui/styles/index.css',
};

export default config;
