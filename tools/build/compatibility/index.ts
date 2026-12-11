import { createRequire } from 'node:module';
import * as z from 'zod';

const uglifierHarmonyOptions = {
  compress: {
    booleans: true,
    collapse_vars: true,
    comparisons: true,
    conditionals: true,
    dead_code: true,
    drop_console: false,
    drop_debugger: true,
    evaluate: true,
    global_defs: {},
    hoist_funs: true,
    hoist_vars: false,
    if_return: true,
    join_vars: true,
    keep_fargs: false,
    keep_fnames: false,
    keep_infinity: false,
    loops: true,
    negate_iife: true,
    passes: 1,
    properties: true,
    pure_getters: false,
    reduce_funcs: false,
    reduce_vars: false,
    sequences: true,
    side_effects: true,
    switches: true,
    top_retain: [],
    toplevel: false,
    unsafe: false,
    unsafe_comps: false,
    unsafe_math: false,
    unsafe_proto: false,
    unused: true,
  },
  ie8: true,
  mangle: {
    eval: false,
    keep_fnames: false,
    properties: false,
    reserved: ['$super'],
    toplevel: false,
  },
  output: {
    ascii_only: true,
    beautify: false,
    bracketize: false,
    comments: /(^!)|Copyright/i,
    indent_level: 4,
    indent_start: 0,
    inline_script: false,
    keep_quoted_props: false,
    max_line_len: 32 * 1024,
    preserve_line: false,
    quote_keys: false,
    quote_style: 0,
    semicolons: true,
    shebang: true,
    width: 80,
    wrap_iife: false,
  },
  parse: {
    bare_returns: false,
    expression: false,
    html5_comments: true,
    shebang: true,
    strict: false,
  },
  sourceMap: {},
};

export const compatibilityFingerprint = JSON.stringify(
  uglifierHarmonyOptions,
  (_key, value: unknown) => (value instanceof RegExp ? value.toString() : value),
);

type Minify = (files: Record<string, string>, options: typeof uglifierHarmonyOptions) => unknown;

const uglifySchema = z.object({
  minify: z.custom<Minify>((value) => typeof value === 'function', {
    error: 'uglify-es sem a função minify.',
  }),
});

const resultSchema = z.object({ error: z.object({ message: z.string() }).optional() });

const destructuringCrash = 'sym.definition is not a function';

const destructuringHint =
  ' O uglify-es 3.3.10 quebra em declarações com desestruturação (ex.: const { a } = b; const [valor, definir] = useState()), e o esbuild não as rebaixa: reescreva sem desestruturar ou evite a dependência que a contém.';

const require = createRequire(import.meta.url);

const loadUglify = (): z.output<typeof uglifySchema> => {
  const loaded: unknown = require('uglify-es');
  return uglifySchema.parse(loaded);
};

export const checkAutodromoCompatibility = (code: string): string | undefined => {
  const result = resultSchema.parse(
    loadUglify().minify({ 0: code }, structuredClone(uglifierHarmonyOptions)),
  );

  return result.error === undefined
    ? undefined
    : `Recusado pelo validador do Autódromo (uglify-es em modo harmony, ATD-06): ${result.error.message}.${result.error.message.includes(destructuringCrash) ? destructuringHint : ''}`;
};
