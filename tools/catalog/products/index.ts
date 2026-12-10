export const productCodes = [
  'sd',
  'ws',
  'ps',
  'pg',
  'pm',
  'lp',
  'pa',
  'pc',
  'lm',
  'ts',
  'blog',
  'all',
] as const;

export type ProductCode = (typeof productCodes)[number];

export const productNames: Readonly<Record<ProductCode, string>> = {
  all: 'Todos os produtos do cliente',
  blog: 'Blog',
  lm: 'Showroom Multimarcas',
  lp: 'Landing Page',
  pa: 'Portal de Assinatura',
  pc: 'Portal de Consórcios',
  pg: 'Portal de Grupo',
  pm: 'Portal de Marcas',
  ps: 'Portal de Seminovos',
  sd: 'Showroom Digital',
  ts: 'Turbo Store',
  ws: 'Workspace',
};

export const isProductCode = (value: string): value is ProductCode =>
  productCodes.some((code) => code === value);
