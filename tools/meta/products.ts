export const products = {} as const satisfies Readonly<Record<string, string>>;

export type Product = keyof typeof products;
