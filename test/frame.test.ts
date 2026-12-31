import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it } from "vitest";
import { STYLE_IDS, checkPicks, draw, loadStyle, loopSeconds } from "../src/lib/avatar";

const box = (markup: string) => new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${markup}</svg>`).getBBox();

describe("one frame of the movement", () => {
  it("is written into the SVG, with no CSS or broken numbers, in every style", async () => {
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      const loop = loopSeconds(s, { seed: "a" });
      for (const at of [0, loop * 0.25, loop * 0.96]) {
        const svg = draw(s, { seed: "a", t: at.toFixed(3) }, { box });
        expect(svg, id).not.toMatch(/<style|NaN|undefined|Infinity/);
        expect(() => new Resvg(svg).render(), id).not.toThrow();
      }
    }
  }, 60000);

  it("comes back to the first frame after one loop", async () => {
    for (const id of ["orb", "mood", "folk", "kit"] as const) {
      const s = await loadStyle(id);
      const loop = loopSeconds(s, { seed: "a" });
      const at = (t: number) => draw(s, { seed: "a", t: String(Math.round(t * 1000) / 1000) }, { box });
      expect(at(loop), id).toBe(at(0));
      expect(at(loop * 0.25), id).not.toBe(at(0));
    }
  });

  it("can leave the background out", async () => {
    const s = await loadStyle("folk");
    // Each drawing names its ids after its content, so compare without them.
    const plain = (svg: string) => svg.replace(/(\sid="|url\(#|href="#)([\w-]+)-[0-9a-z]+/g, "$1$2");
    const behind = /(<g clip-path="url\(#canvas\)">)<rect [^>]*\/>/;
    const full = plain(draw(s, { seed: "a" }));
    expect(full).toMatch(behind);
    expect(plain(draw(s, { seed: "a" }, { transparent: true }))).toBe(full.replace(behind, "$1"));
  });

  it("takes only plain seconds", async () => {
    const s = await loadStyle("orb");
    expect(checkPicks(s, { t: "2.5" })).toBeNull();
    for (const t of ["-1", "1e9", "x", ""]) expect(checkPicks(s, { t })).toMatch(/seconds/);
  });
});
