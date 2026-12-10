import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { expectedTsconfigPaths, locatePath, matchAlias } from '@/tools/architecture/areas';

const tsconfigSchema = z.object({
  compilerOptions: z.object({ paths: z.record(z.string(), z.array(z.string())) }),
});

describe('aliases das camadas', () => {
  it('mantém tsconfig.json alinhado à tabela única de aliases', () => {
    const tsconfig = tsconfigSchema.parse(
      JSON.parse(readFileSync(join(process.cwd(), 'tsconfig.json'), 'utf8')),
    );

    expect(tsconfig.compilerOptions.paths).toStrictEqual(expectedTsconfigPaths());
  });

  it('resolve aliases internos para a pasta da camada', () => {
    expect(matchAlias('@/core')).toMatchObject({ layer: 'core', rest: [], target: 'src/core' });
    expect(matchAlias('@/plugins/carrossel/index')).toMatchObject({
      layer: 'plugins',
      rest: ['carrossel', 'index'],
      target: 'src/plugins/carrossel/index',
    });
    expect(matchAlias('@/coreless')).toBeUndefined();
    expect(matchAlias('zod')).toBeUndefined();
  });
});

describe('locatePath', () => {
  it('identifica camada, cliente e escopo do arquivo', () => {
    expect(locatePath('eslint.config.ts')).toMatchObject({ layer: 'root' });
    expect(locatePath('src/core/dom/query.ts')).toMatchObject({ layer: 'core', scope: 'src/core' });
    expect(locatePath('src/plugins/carrossel/index.ts')).toMatchObject({
      layer: 'plugins',
      scope: 'src/plugins/carrossel',
    });
    expect(locatePath('clients\\acme\\sd\\ocultar-cpf-formulario\\entry.ts')).toMatchObject({
      client: 'acme',
      layer: 'clients',
      scope: 'clients/acme/sd/ocultar-cpf-formulario',
    });
    expect(locatePath('clients/acme/client.ts')).toMatchObject({
      client: 'acme',
      layer: 'clients',
      scope: undefined,
    });
    expect(locatePath('globals/marcas/fiat/exibir-selo-rodape/entry.ts')).toMatchObject({
      layer: 'globals',
      scope: 'globals/marcas/fiat/exibir-selo-rodape',
    });
    expect(locatePath('docs/decisoes/README.md')).toMatchObject({ layer: 'other' });
  });
});
