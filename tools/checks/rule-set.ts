import { explain, type PipelineRule } from "#tools/checks/pipeline-rules.ts";
import type { ESLint, Linter } from "eslint";

export type Rules = Readonly<Record<string, RuleDefinition>>;

type RuleDefinition = NonNullable<ESLint.Plugin["rules"]>[string];

export function pickRules(
  plugin: ESLint.Plugin,
  names: readonly string[],
): Rules {
  return Object.fromEntries(
    names.map((name) => {
      const rule = plugin.rules?.[name];
      if (rule === undefined) {
        throw new Error(`A regra "${name}" não existe no plugin.`);
      }
      return [name, rule];
    }),
  );
}

export function ruleSet(
  rule: PipelineRule,
  rules: Rules,
  options: Readonly<Record<string, readonly unknown[]>> = {},
): Linter.Config {
  for (const name of Object.keys(options)) {
    if (!(name in rules)) {
      throw new Error(
        `Opções para a regra "${name}", que não está no conjunto.`,
      );
    }
  }
  const namespace = rule.id.toLowerCase();
  return {
    name: rule.id,
    plugins: {
      [namespace]: {
        rules: Object.fromEntries(
          Object.entries(rules).map(([name, definition]) => [
            name,
            withExplanation(rule, definition),
          ]),
        ),
      },
    },
    rules: Object.fromEntries(
      Object.keys(rules).map((name): [string, Linter.RuleEntry] => [
        `${namespace}/${name}`,
        ["error", ...(options[name] ?? [])],
      ]),
    ),
  };
}

function withExplanation(
  rule: PipelineRule,
  definition: RuleDefinition,
): RuleDefinition {
  const messages = Object.entries(definition.meta?.messages ?? {}).map(
    ([id, text]): [string, string] => [id, explain(rule, text)],
  );
  return {
    ...definition,
    meta: { ...definition.meta, messages: Object.fromEntries(messages) },
  };
}
