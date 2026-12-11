import { join } from 'node:path';

import { layerBoundaries } from '@/tools/eslint/rules/layer-boundaries';
import { repositoryFile, ruleTester } from '@/tools/testing/rule-tester';

const plugin = 'clients/acme/sd/ocultar-cpf-formulario';
const global = 'globals/produtos/sd/exibir-selo-rodape';

ruleTester.run('layer-boundaries', layerBoundaries, {
  invalid: [
    {
      code: "import { buildPlugins } from '@/tools/build';\nexport const Aviso = () => <p>{String(buildPlugins)}</p>;",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/entry.tsx`),
    },
    {
      code: "import { checkImport } from '@/tools/architecture/imports';\nexport const Selo = () => <span>{String(checkImport)}</span>;",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile('src/ui/selo/index.tsx'),
    },
    {
      code: "import { a } from '@/autodromo';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile('src/core/dom/query.ts'),
    },
    {
      code: "import { a } from '@/core/dom/query';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile('src/ui/button.ts'),
    },
    {
      code: "export * from '@/clients/outro/client';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: "import { schema } from '@/tools/metadata/plugin-schema';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/plugin.ts`),
    },
    {
      code: 'await import(modulo);',
      errors: [{ messageId: 'dynamic' }],
      filename: repositoryFile('src/core/index.ts'),
    },
    {
      code: "type A = typeof import('@/clients/acme/client');",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${global}/entry.ts`),
    },
    {
      code: "import { formatar } from '@/clients/acme/sd/exibir-preco-card/formatar-preco';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: "import { formatar } from '@/clients/acme/sd/exibir-preco-card/formatar-preco';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/mascarar-cpf/index.ts`),
    },
    {
      code: "import { formatar } from '@/clients/outro/sd/ocultar-cpf-formulario/formatar-preco';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: "import { selo } from '@/globals/marcas/fiat/exibir-selo-topo/montar-selo';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${global}/montar-selo/index.ts`),
    },
    {
      code: "import { selo } from '@/globals/produtos/sd/exibir-selo-rodape/montar-selo';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: "import { mascara } from '@/clients/acme/sd/ocultar-cpf-formulario/mascarar-cpf';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${global}/entry.ts`),
    },
    {
      code: "import type { PluginMetadata } from '@/tools/metadata/plugin-schema';",
      errors: [{ messageId: 'boundary' }],
      filename: repositoryFile(`${plugin}/mascarar-cpf/index.ts`),
    },
  ],
  valid: [
    { code: "import { a } from '@/core';", filename: repositoryFile('src/ui/button.ts') },
    {
      code: "import type { PluginMetadata } from '@/tools/metadata/plugin-schema';",
      filename: repositoryFile(`${plugin}/plugin.ts`),
    },
    {
      code: "import { cliente } from '@/clients/acme/client';",
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: `import { mascara } from '@/${plugin}/mascarar-cpf';`,
      filename: repositoryFile(`${plugin}/entry.ts`),
    },
    {
      code: `import { validar } from '@/${plugin}/mascarar-cpf/validar-cpf';`,
      filename: repositoryFile(`${plugin}/mascarar-cpf/index.ts`),
    },
    {
      code: `import { mascara } from '@/${plugin}/mascarar-cpf';`,
      filename: repositoryFile(`${plugin}/formatar-campo/index.ts`),
    },
    {
      code: "import { cliente } from '@/clients/acme/client';",
      filename: repositoryFile(`${plugin}/mascarar-cpf/index.ts`),
    },
    {
      code: `import { selo } from '@/${global}/montar-selo';`,
      filename: repositoryFile(`${global}/entry.ts`),
    },
    { code: "import { a } from './a';", filename: repositoryFile('src/core/index.ts') },
    { code: "import { a } from '@/autodromo';", filename: join(process.cwd(), '..', 'fora.ts') },
  ],
});
