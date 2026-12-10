import * as z from 'zod';

import { productCodes } from '@/tools/catalog/products';
import { kebabCasePattern } from '@/tools/naming';

const hostname =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const clientProductCodes = productCodes.filter(
  (code): code is Exclude<(typeof productCodes)[number], 'all'> => code !== 'all',
);

const uniqueList = <T extends z.ZodType<string>>(item: T, label: string) =>
  z.array(item).refine((values) => new Set(values).size === values.length, {
    error: `${label} não pode ter itens repetidos.`,
  });

export const clientMetadataSchema = z.strictObject({
  distinctFrom: uniqueList(
    z.string().regex(kebabCasePattern, { error: 'Use o slug kebab-case de um cliente existente.' }),
    'distinctFrom',
  ).optional(),
  domains: uniqueList(
    z
      .string()
      .regex(hostname, { error: 'Use apenas o domínio em minúsculas, sem protocolo nem caminho.' }),
    'domains',
  ).min(1, { error: 'Informe ao menos um domínio ou canal conhecido.' }),
  name: z.string().trim().min(1, { error: 'Informe o nome legível do cliente.' }),
  products: uniqueList(z.enum(clientProductCodes), 'products').min(1, {
    error: 'Informe ao menos um produto do Autódromo em uso (ATD-03).',
  }),
});

export type ClientMetadata = z.input<typeof clientMetadataSchema>;
