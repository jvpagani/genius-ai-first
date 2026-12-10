import { noComments } from '@/tools/eslint/rules/no-comments';
import { ruleTester } from '@/tools/testing/rule-tester';

ruleTester.run('no-comments', noComments, {
  invalid: [
    { code: 'const a = 1; // nota', errors: [{ messageId: 'comment' }] },
    { code: '/* bloco */ const a = 1;', errors: [{ messageId: 'comment' }] },
    { code: '/** jsdoc */ export const a = 1;', errors: [{ messageId: 'comment' }] },
    { code: '// eslint-disable-next-line\nconst a = 1;', errors: [{ messageId: 'comment' }] },
    { code: '// @ts-ignore\nconst a = 1;', errors: [{ messageId: 'comment' }] },
  ],
  valid: [
    'const a = 1;',
    'const url = "http://exemplo.com/*x*/";',
    '// @ts-expect-error bug conhecido na tipagem da biblioteca\nconst a: string = 1;',
  ],
});
