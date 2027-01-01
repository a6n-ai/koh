import { describe, expect, it } from "vitest";
import { STYLE_IDS, checkPicks, draw, loadStyle, optionsSchema, resolved } from "../src/lib/avatar";
import { presets } from "../src/lib/presets";

describe("avatar styles", () => {
  it("lists options and draws every style, repeatably", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      expect(s.parts.length + s.colors.length).toBeGreaterThan(1);
      expect(draw(s, { seed: "a" })).toBe(draw(s, { seed: "a" }));
    }
  });

  it("applies a pick and rejects values the style does not have", async () => {
    const s = await loadStyle("folk");
    const hair = s.parts.find((p) => p.key === "hair")!;
    const two = hair.variants.slice(0, 2).map((v) => draw(s, { seed: "a", hair: v }));
    expect(two[0]).not.toBe(two[1]);
    expect(checkPicks(s, { seed: "a", hair: hair.variants[0], skinColor: "ff0000" })).toBeNull();
    expect(checkPicks(s, { hair: "nope" })).not.toBeNull();
    expect(checkPicks(s, { head: "none" })).not.toBeNull();
    expect(checkPicks(s, { facialHair: "none" })).toBeNull();
    expect(checkPicks(s, { hairColor: "red" })).not.toBeNull();
    expect(checkPicks(s, { rotate: "90" })).not.toBeNull();
  });

  it("publishes only values it accepts", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      const { properties } = optionsSchema(id, s);
      for (const [key, rule] of Object.entries(properties) as [string, { enum?: (string | number)[] }][]) {
        if (key === "size") continue;
        for (const v of rule.enum ?? []) expect(checkPicks(s, { [key]: String(v) }), `${id} ${key}=${v}`).toBeNull();
      }
    }
  }, 30000);

  it("draws every folk and kit part", async () => {
    for (const id of ["folk", "kit"] as const) {
      const s = await loadStyle(id);
      for (const p of s.parts) for (const v of p.variants) expect(draw(s, { seed: "a", [p.key]: v }), `${id} ${p.key}=${v}`).toContain("<svg");
    }
  }, 30000);

  it("shows a picked colour whatever paint the seed chose", async () => {
    for (const [id, key] of [["folk", "skinColor"], ["folk", "hairColor"], ["kit", "backgroundColor"]] as const) {
      const s = await loadStyle(id);
      for (let i = 0; i < 10; i++) {
        const base = { seed: `c${i}`, hair: "curtains" };
        const picks = id === "folk" ? base : { seed: base.seed };
        expect(draw(s, { ...picks, [key]: "ff0000" }), `${id} ${key} ${i}`).toContain("#ff0000");
      }
    }
  });

  it("gives different drawings different ids", async () => {
    const s = await loadStyle("mood");
    const ids = (v: string) => [...v.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    const a = draw(s, { seed: "a", faceColor: "ff0000" }), b = draw(s, { seed: "a", faceColor: "00ff00" });
    expect(ids(a).length).toBeGreaterThan(0);
    expect(ids(a).filter((i) => ids(b).includes(i))).toEqual([]);
  });

  it("offers presets every style accepts", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      const list = presets(id, s);
      expect(list.length, id).toBeGreaterThan(5);
      for (const p of list) expect(checkPicks(s, p.picks), `${id} ${p.name}`).toBeNull();
    }
  });

  it("reports the part a drawing shows", async () => {
    const s = await loadStyle("folk");
    expect(resolved(s, { seed: "a", hair: "curtains", glasses: "none" })).toMatchObject({ hair: "curtains", glasses: "none" });
  });

  it("ignores parts another style owns instead of throwing", async () => {
    const tool = await loadStyle("kit");
    expect(draw(tool, { seed: "a", accessory: "partyHat", skinColor: "ffffff" })).toBe(draw(tool, { seed: "a" }));
  });

  it("animates only when asked, and only the eyes blink", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      expect(draw(s, { seed: "a" }), id).not.toContain("<style>");
      const moving = draw(s, { seed: "a", animate: "1" });
      expect(moving, id).toContain("prefers-reduced-motion");
      // A definition with movements of its own plays those instead of the bob.
      expect(moving, id).toMatch(/@keyframes koh-[a-z0-9]+\{/);
    }
    const face = await loadStyle("folk");
    expect(draw(face, { seed: "a", animate: "1" })).toContain("scale(1,0.1)");
    // Heads and faces move, not only eyelids.
    expect(draw(face, { seed: "a", animate: "1" })).toContain("rotate(-1.8deg)");
    expect(checkPicks(face, { animate: "yes" })).not.toBeNull();
  });
});
