import { noRelativeImports } from "#tools/checks/no-relative-imports.ts";
import type { PipelineRule } from "#tools/checks/pipeline-rules.ts";
import { pickRules, ruleSet } from "#tools/checks/rule-set.ts";
import { Linter, type Rule } from "eslint";
import { describe, expect, it } from "vitest";

const sample: PipelineRule = { fix: "faça assim.", id: "TEST-1" };

const problem: Rule.RuleModule = {
  create: (context) => ({
    Program(node) {
      context.report({ messageId: "found", node });
    },
  }),
  meta: { messages: { found: "Problema." }, schema: false },
};

describe("ruleSet", () => {
  it("names the plugin after the pipeline rule and turns every rule on", () => {
    const config = ruleSet(sample, { problem });
    expect(config.name).toBe("TEST-1");
    expect(Object.keys(config.plugins ?? {})).toEqual(["test-1"]);
    expect(config.rules).toEqual({ "test-1/problem": ["error"] });
  });

  it("passes the options of each rule", () => {
    const config = ruleSet(sample, { problem }, { problem: [{ a: 1 }] });
    expect(config.rules).toEqual({ "test-1/problem": ["error", { a: 1 }] });
  });

  it("refuses options for a rule outside the set", () => {
    expect(() => ruleSet(sample, { problem }, { other: [] })).toThrow(
      '"other"',
    );
  });

  it("reports with the rule id and how to fix", () => {
    const messages = new Linter().verify("const a = 1;", [
      ruleSet(sample, { problem }),
    ]);
    expect(messages.map((message) => message.message)).toEqual([
      "TEST-1: Problema. Como corrigir: faça assim.",
    ]);
    expect(messages[0]?.ruleId).toBe("test-1/problem");
  });

  it("keeps the data of the original message", () => {
    const messages = new Linter().verify('import a from "./a.ts";', [
      ruleSet(sample, { "no-relative-imports": noRelativeImports }),
    ]);
    expect(messages[0]?.message).toBe(
      'TEST-1: Import relativo "./a.ts". Como corrigir: faça assim.',
    );
  });
});

describe("pickRules", () => {
  it("picks the named rules of a plugin", () => {
    expect(pickRules({ rules: { problem } }, ["problem"])).toEqual({
      problem,
    });
  });

  it("refuses a rule the plugin does not have", () => {
    expect(() => pickRules({ rules: { problem } }, ["missing"])).toThrow(
      '"missing"',
    );
  });
});
