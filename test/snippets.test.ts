import { describe, expect, it } from "vitest";
import { snippets } from "../src/lib/snippets";

const by = (list: { name: string; code: string }[]) => Object.fromEntries(list.map((s) => [s.name, s.code]));

describe("snippets", () => {
  it("keeps a quote or markup in a seed from breaking out of the code", () => {
    const s = by(snippets("mood", { seed: `o'neil"<x>` }, { type: "svg", size: 64 }));
    expect(s.HTML).not.toContain("<x>");
    expect(s.URL).not.toMatch(/['"<>]/);
    expect(s.MCP).toContain(`o'\\''neil`);
  });

  it("drops movement from a PNG", () => {
    const picks = { seed: "a", animate: "1" };
    expect(by(snippets("orb", picks, { type: "svg", size: 64 })).URL).toContain("animate=1");
    expect(by(snippets("orb", picks, { type: "png", size: 64 })).URL).not.toContain("animate");
  });
});
