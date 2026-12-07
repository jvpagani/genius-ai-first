import { gitignore } from "#tools/checks/gitignore.ts";
import { describe, expect, it } from "vitest";

describe("gitignore", () => {
  it("skips blank lines and comments", () => {
    const ignored = gitignore("\n# dist\n\n");
    expect(ignored("dist", true)).toBe(false);
    expect(ignored("# dist", false)).toBe(false);
  });

  it("matches a pattern without slash at any depth", () => {
    const ignored = gitignore("*.tsbuildinfo\n.env\n");
    expect(ignored("a.tsbuildinfo", false)).toBe(true);
    expect(ignored("tools/x/b.tsbuildinfo", false)).toBe(true);
    expect(ignored("src/.env", false)).toBe(true);
    expect(ignored("src/a.ts", false)).toBe(false);
  });

  it("applies a trailing slash only to folders", () => {
    const ignored = gitignore("dist/\n");
    expect(ignored("dist", true)).toBe(true);
    expect(ignored("src/dist", true)).toBe(true);
    expect(ignored("dist", false)).toBe(false);
  });

  it("anchors a pattern with a slash to the root", () => {
    const ignored = gitignore(".claude/settings.local.json\n/build\n");
    expect(ignored(".claude/settings.local.json", false)).toBe(true);
    expect(ignored("x/.claude/settings.local.json", false)).toBe(false);
    expect(ignored("build", true)).toBe(true);
    expect(ignored("src/build", true)).toBe(false);
  });

  it("keeps the star inside one segment", () => {
    const ignored = gitignore(".env.*\nsrc/*.log\n");
    expect(ignored(".env.local", false)).toBe(true);
    expect(ignored(".env", false)).toBe(false);
    expect(ignored("src/a.log", false)).toBe(true);
    expect(ignored("src/a/b.log", false)).toBe(false);
  });

  it("lets a double star cross folders", () => {
    const ignored = gitignore("**/cache\na/**/b\nlogs/**\n");
    expect(ignored("cache", true)).toBe(true);
    expect(ignored("x/y/cache", true)).toBe(true);
    expect(ignored("a/b", true)).toBe(true);
    expect(ignored("a/x/y/b", false)).toBe(true);
    expect(ignored("logs/today.txt", false)).toBe(true);
    expect(ignored("logs", true)).toBe(false);
  });

  it("matches question marks, classes and escapes", () => {
    const ignored = gitignore("?.txt\n[ab].md\n[!c].css\n\\#notes\n");
    expect(ignored("a.txt", false)).toBe(true);
    expect(ignored("ab.txt", false)).toBe(false);
    expect(ignored("b.md", false)).toBe(true);
    expect(ignored("c.md", false)).toBe(false);
    expect(ignored("d.css", false)).toBe(true);
    expect(ignored("c.css", false)).toBe(false);
    expect(ignored("#notes", false)).toBe(true);
  });

  it("lets a later negation include again", () => {
    const ignored = gitignore("*.log\n!keep.log\n");
    expect(ignored("a.log", false)).toBe(true);
    expect(ignored("keep.log", false)).toBe(false);
  });

  it("reads the patterns of this repository", () => {
    const ignored = gitignore(
      "*.tsbuildinfo\n.cache/\n.claude/settings.local.json\n.env\n.env.*\n.eslintcache\n.scratch/\ncoverage/\ndist/\nnode_modules/\n",
    );
    expect(ignored(".scratch", true)).toBe(true);
    expect(ignored("node_modules", true)).toBe(true);
    expect(ignored(".claude", true)).toBe(false);
    expect(ignored("src", true)).toBe(false);
  });
});
