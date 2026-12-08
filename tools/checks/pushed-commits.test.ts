import { commitMessageProblems } from "#tools/checks/commit-message.ts";
import {
  type Commit,
  pushedCommitViolations,
  pushedRefs,
} from "#tools/checks/pushed-commits.ts";
import { formatViolation } from "#tools/checks/report.ts";
import { describe, expect, it } from "vitest";

const clients = ["acme", "beta"];

const sha = "1ac7492aec7c7dc9a68b2575001b60223985dcc5";

function problems(commit: Omit<Commit, "sha">): string[] {
  return pushedCommitViolations([{ ...commit, sha }], clients).map(
    formatViolation,
  );
}

describe("pushedCommitViolations", () => {
  it("accepts a commit whose scope lists the clients of its own files", () => {
    expect(
      problems({
        files: ["clients/acme/client.ts", "clients/beta/client.ts"],
        message: "feat(acme,beta): ajusta os clientes\n",
      }),
    ).toEqual([]);
  });

  it("refuses an amend whose final files touch a client the scope omits", () => {
    const message = "feat: ajusta\n";
    expect(commitMessageProblems(message, [], clients)).toEqual([]);
    expect(problems({ files: ["clients/acme/client.ts"], message })).toEqual([
      expect.stringMatching(
        /^commit 1ac7492aec7c Formato de commit: O commit toca clients\/acme: o escopo é obrigatório e lista esses clientes\. Como corrigir: /u,
      ),
    ]);
  });

  it("accepts an amend that adds a client to the files of the commit", () => {
    const message = "feat(acme,beta): ajusta os clientes\n";
    expect(
      commitMessageProblems(message, ["clients/beta/client.ts"], clients),
    ).toEqual(['"acme" no escopo, mas o commit não toca clients/acme.']);
    expect(
      problems({
        files: ["clients/acme/client.ts", "clients/beta/client.ts"],
        message,
      }),
    ).toEqual([]);
  });

  it("refuses a header outside the format", () => {
    expect(
      problems({
        files: [],
        message: "Merge pull request #2 from origem/ramo\n",
      }),
    ).toEqual([
      expect.stringMatching(
        /^commit 1ac7492aec7c Formato de commit: Cabeçalho "Merge pull request #2 from origem\/ramo" fora do formato/u,
      ),
    ]);
  });
});

describe("pushedRefs", () => {
  it("reads the refs being pushed and skips deletions", () => {
    const zero = "0".repeat(40);
    expect(
      pushedRefs(
        [
          `refs/heads/main ${sha} refs/heads/main ${"b".repeat(40)}`,
          `refs/heads/new ${"c".repeat(40)} refs/heads/new ${zero}`,
          `(delete) ${zero} refs/heads/old ${"d".repeat(40)}`,
          "",
        ].join("\n"),
      ),
    ).toEqual([
      { local: sha, remote: "b".repeat(40) },
      { local: "c".repeat(40), remote: zero },
    ]);
  });
});
