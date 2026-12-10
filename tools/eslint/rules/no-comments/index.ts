import type { Rule } from 'eslint';

const allowedDirective = /^\s*@ts-expect-error\b/;

export const noComments: Rule.RuleModule = {
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (!allowedDirective.test(comment.value) && comment.loc) {
          context.report({ loc: comment.loc, messageId: 'comment' });
        }
      }
    },
  }),
  meta: {
    docs: { description: 'Proíbe comentários em código autoral (BAS-06).' },
    messages: {
      comment:
        'Comentários são proibidos em código autoral (BAS-06). Expresse a intenção no código ou no plugin.ts.',
    },
    schema: [],
    type: 'suggestion',
  },
};
