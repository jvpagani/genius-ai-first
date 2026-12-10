import * as z from 'zod';

import { productCodes } from '@/tools/catalog/products';

const pluginStatuses = ['active', 'draft', 'inactive'] as const;

export const pluginMetadataSchema = z.strictObject({
  author: z.string().trim().min(1, { error: 'Informe o autor.' }),
  createdAt: z.iso.date({ error: 'Use a data no formato AAAA-MM-DD.' }),
  description: z
    .string()
    .trim()
    .min(1, { error: 'Informe uma descrição curta em pt-BR.' })
    .max(160, { error: 'A descrição deve ter no máximo 160 caracteres.' }),
  pages: z
    .array(z.string().trim().min(1, { error: 'Página-alvo vazia.' }))
    .min(1, { error: 'Informe ao menos uma página-alvo.' }),
  product: z.enum(productCodes),
  status: z.enum(pluginStatuses),
  ticket: z.string().trim().min(1, { error: 'Informe o chamado de origem.' }),
});

export type PluginMetadata = z.input<typeof pluginMetadataSchema>;
