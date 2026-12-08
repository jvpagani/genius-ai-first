import type { Rule, SourceCode } from "eslint";

type Comment = ReturnType<SourceCode["getAllComments"]>[number];

const blockLintDirective =
  /^eslint(?:-enable|-disable(?:-next-line|-line)?)?(?:\s|$)/u;
const lineLintDirective = /^eslint-disable(?:-next-line|-line)(?:\s|$)/u;
const reference = /^\/\s*<reference\s/u;
const expectError = /^@ts-expect-error(?![\w-])(?<reason>.*)$/su;

function problemOf(comment: Comment): "comment" | "reasonless" | undefined {
  const text = comment.value.trim();
  const lintDirective =
    comment.type === "Line" ? lineLintDirective : blockLintDirective;
  if (lintDirective.test(text)) {
    return undefined;
  }
  if (comment.type === "Line" && reference.test(text)) {
    return undefined;
  }
  const expectation = expectError.exec(text);
  if (expectation !== null) {
    const reason = expectation.groups?.["reason"] ?? "";
    return /\p{L}/u.test(reason) ? undefined : "reasonless";
  }
  return "comment";
}

export const noComments: Rule.RuleModule = {
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const problem = problemOf(comment);
          if (problem !== undefined && comment.loc) {
            context.report({ loc: comment.loc, messageId: problem });
          }
        }
      },
    };
  },
  meta: {
    messages: {
      comment: "Comentário que não é diretiva de ferramenta.",
      reasonless: "`@ts-expect-error` sem motivo.",
    },
    schema: [],
    type: "suggestion",
  },
};
