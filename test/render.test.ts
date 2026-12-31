import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STYLE_IDS, draw, loadStyle } from "../src/lib/avatar";

const DIR = new URL("../src/lib/styles/", import.meta.url);
const ELEMENTS = ["circle", "clipPath", "defs", "ellipse", "g", "line", "linearGradient", "mask", "path", "pattern", "polygon", "polyline", "rect", "stop"];
const only = (value: object | undefined, allowed: string[], where: string) => expect(Object.keys(value ?? {}).filter((k) => !allowed.includes(k)), where).toEqual([]);

describe("renderer", () => {
  // A new definition file must not be drawn wrong in silence, or carry script into an SVG.
  it("draws everything the definition files use", () => {
    for (const file of readdirSync(DIR)) {
      const def = JSON.parse(readFileSync(new URL(file, DIR), "utf8"));
      const walk = (list: any[] = []) => {
        for (const el of list) {
          only(el, ["type", "name", "attributes", "children"], file);
          expect(["element", "component"], file).toContain(el.type);
          if (el.type === "element") expect(ELEMENTS, file).toContain(el.name);
          else expect(Object.keys(def.components), file).toContain(el.name);
          for (const [key, value] of Object.entries(el.attributes ?? {})) {
            expect(key, file).toMatch(/^(?!on)[a-zA-Z][\w:-]*$/);
            expect(key === "href" && !String(value).startsWith("#"), file).toBe(false);
            if (typeof value !== "string") expect((value as { type: string }).type, file).toBe("color");
          }
          walk(el.children);
        }
      };
      only(def, ["$schema", "$comment", "meta", "canvas", "attributes", "components", "colors"], file);
      walk(def.canvas.elements);
      for (const c of Object.values<any>(def.components)) {
        only(c, ["width", "height", "probability", "rotate", "scale", "translate", "variants"], file);
        for (const v of Object.values<any>(c.variants)) {
          only(v, ["elements", "weight", "hides", "tags"], file);
          walk(v.elements);
        }
      }
      for (const c of Object.values<any>(def.colors)) only(c, ["values", "contrastTo", "notEqualTo", "minContrast"], file);
    }
  });

  // A change here means every existing seed now draws a different avatar.
  it("keeps drawing the same avatar for a seed", async () => {
    const hashes: Record<string, string> = {};
    for (const id of STYLE_IDS) {
      const s = await loadStyle(id);
      const svg = Array.from({ length: 200 }, (_, i) => draw(s, { seed: `s${i}` })).join("");
      hashes[id] = createHash("sha256").update(svg).digest("hex").slice(0, 16);
    }
    expect(hashes).toMatchInlineSnapshot(`
      {
        "crew": "9eab4cae9b0e1050",
        "folk": "1d25a13b28a84c22",
        "ink": "78fac6c1351a991f",
        "kit": "e809a9cfa0231125",
        "pebble": "21163c5d22216480",
        "sketch": "4003fb0a2f771db8",
        "spark": "9c3a818f66332c05",
        "sprite": "beab1b08bf857ccd",
      }
    `);
  }, 30000);
});
