export const platforms = {} as const satisfies Readonly<Record<string, string>>;

export type Platform = keyof typeof platforms;
