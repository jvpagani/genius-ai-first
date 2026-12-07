import {
  commitMessageProblems,
  splitNames,
} from "#tools/checks/commit-message.ts";
import { commitMessage, explain } from "#tools/checks/pipeline-rules.ts";
import { report, type Violation } from "#tools/checks/report.ts";
import { listClients } from "#tools/meta/read.ts";
import { execFileSync } from "node:child_process";
import { text } from "node:stream/consumers";

export interface Commit {
  readonly files: readonly string[];
  readonly message: string;
  readonly sha: string;
}

export interface PushedRef {
  readonly local: string;
  readonly remote: string;
}

const absent = /^0+$/u;

export function commitsToPush(ref: PushedRef): string[] {
  const base =
    absent.test(ref.remote) || !isKnownCommit(ref.remote)
      ? "--remotes"
      : ref.remote;
  return git(["log", "--format=%H", "--reverse", ref.local, "--not", base])
    .split("\n")
    .filter((sha) => sha !== "");
}

export function pushedCommitViolations(
  commits: readonly Commit[],
  clients: readonly string[],
): Violation[] {
  return commits.flatMap((commit) =>
    commitMessageProblems(commit.message, commit.files, clients).map(
      (problem) => ({
        file: `commit ${commit.sha.slice(0, 12)}`,
        message: explain(commitMessage, problem),
      }),
    ),
  );
}

export function pushedRefs(input: string): PushedRef[] {
  return input.split(/\r?\n/u).flatMap((line) => {
    const [, local, , remote] = line.trim().split(/\s+/u);
    return local === undefined || remote === undefined || absent.test(local)
      ? []
      : [{ local, remote }];
  });
}

export function readCommit(sha: string): Commit {
  return {
    files: splitNames(
      git(["show", "--format=", "--name-only", "--no-renames", "-z", sha]),
    ),
    message: git(["log", "-1", "--format=%B", sha]),
    sha,
  };
}

function git(args: readonly string[]): string {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

function isKnownCommit(sha: string): boolean {
  try {
    git(["log", "-1", "--format=%H", sha]);
    return true;
  } catch {
    return false;
  }
}

if (import.meta.main) {
  const shas = new Set(
    pushedRefs(await text(process.stdin)).flatMap(commitsToPush),
  );
  const clients = await listClients(".");
  report(
    pushedCommitViolations(
      [...shas].map(readCommit),
      clients.map(({ slug }) => slug),
    ),
  );
}
