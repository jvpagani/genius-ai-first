import { noRelativeImports } from '@/tools/eslint/rules/no-relative-imports';
import { ruleTester } from '@/tools/testing/rule-tester';

ruleTester.run('no-relative-imports', noRelativeImports, {
  invalid: [
    { code: "import { a } from './a';", errors: [{ messageId: 'relative' }] },
    { code: "import type { A } from '../a';", errors: [{ messageId: 'relative' }] },
    { code: "export { a } from './a';", errors: [{ messageId: 'relative' }] },
    { code: "export * from '../a';", errors: [{ messageId: 'relative' }] },
    { code: "await import('./a');", errors: [{ messageId: 'relative' }] },
    { code: 'await import(`../a`);', errors: [{ messageId: 'relative' }] },
    { code: "type A = typeof import('./a');", errors: [{ messageId: 'relative' }] },
  ],
  valid: ["import { a } from '@/core';", "import * as z from 'zod';", 'export const a = 1;'],
});
