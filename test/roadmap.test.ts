import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const roadmap = readFileSync(new URL("../ROADMAP.md", import.meta.url), "utf8");
const phases = roadmap.split("\n").filter((line) => /^## \d+\. /.test(line));

describe("ROADMAP.md", () => {
  it("lists the phases", () => {
    expect(phases.length).toBeGreaterThan(0);
  });

  it.each(phases)("carries a parenthesised state in %s", (heading) => {
    expect(heading).toMatch(/\([^)]+\)\s*$/);
  });

  it("does not describe a phase as agent work done", () => {
    expect(roadmap).not.toMatch(/agent work done/i);
  });

  it("does not link the open launch decision from a phase marked done", () => {
    const inPhases = roadmap.split(/^## Waiting on the owner/m)[0];
    expect(inPhases).not.toMatch(/issues\/143\)/);
  });
});
