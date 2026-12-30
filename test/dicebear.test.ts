import { describe, expect, it } from "vitest";
import { STYLE_IDS, checkPicks, draw, loadStyle } from "../src/lib/dicebear";

describe("dicebear styles", () => {
  it("lists options and draws every style, repeatably", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      expect(s.parts.length + s.colors.length).toBeGreaterThan(1);
      expect(draw(s, { seed: "a" })).toBe(draw(s, { seed: "a" }));
    }
  });

  it("applies a pick and rejects values the style does not have", async () => {
    const s = await loadStyle("lorelei");
    const hair = s.parts.find((p) => p.key === "hair")!;
    const two = hair.variants.slice(0, 2).map((v) => draw(s, { seed: "a", hair: v }));
    expect(two[0]).not.toBe(two[1]);
    expect(checkPicks(s, { seed: "a", hair: hair.variants[0], skinColor: "ff0000" })).toBeNull();
    expect(checkPicks(s, { hair: "nope" })).not.toBeNull();
    expect(checkPicks(s, { head: "none" })).not.toBeNull();
    expect(checkPicks(s, { beard: "none" })).toBeNull();
    expect(checkPicks(s, { hairColor: "red" })).not.toBeNull();
    expect(checkPicks(s, { rotate: "90" })).not.toBeNull();
  });
});
