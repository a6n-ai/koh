import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it } from "vitest";
import { DEFAULT_AI, DEFAULT_TOOL, SCHEMA_AI, SCHEMA_TOOL, aiFace, aiLayers, toolFace, toolLayers } from "../src/lib/mascot";
import { DEFS } from "../src/lib/parts";

const N = 256;
const GAP = 2;

function pixels(inner: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 512 512">${DEFS}${inner}</svg>`;
  return new Resvg(svg).render().pixels;
}
const alpha = (inner: string) => {
  const p = pixels(inner);
  const m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) m[i] = p[i * 4 + 3] > 60 ? 1 : 0;
  return m;
};
const dark = (inner: string) => {
  const p = pixels(inner);
  const m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) m[i] = p[i * 4 + 3] > 60 && p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] < 200 ? 1 : 0;
  return m;
};
function hits(a: Uint8Array, b: Uint8Array, r = GAP) {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (!a[y * N + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && xx < N && yy >= 0 && yy < N && b[yy * N + xx]) return true;
        }
    }
  return false;
}
const inside = (body: Uint8Array, face: Uint8Array) => {
  for (let i = 0; i < N * N; i++) if (face[i] && !body[i]) return false;
  return true;
};

const WORST_EYES = ["big"];
const WORST_MOUTH = ["tongue"];

describe("AI avatar", () => {
  it("keeps the face inside every body shape", () => {
    const bad: string[] = [];
    for (const shape of SCHEMA_AI.shape)
      for (const eyes of WORST_EYES)
        for (const mouth of WORST_MOUTH) {
          const l = aiLayers({ ...DEFAULT_AI, shape, fill: "white", eyes, mouth });
          if (!inside(alpha(l.body), alpha(l.eyes + l.mouth))) bad.push(`${shape} x ${eyes} x ${mouth}`);
        }
    expect(bad).toEqual([]);
  });

  it("keeps the face clear of tops, sides and extras", () => {
    const bad: string[] = [];
    for (const shape of SCHEMA_AI.shape) {
      const base = aiLayers({ ...DEFAULT_AI, shape, eyes: "big", mouth: "tongue" });
      const face = alpha(base.eyes + base.mouth);
      for (const k of ["top", "side", "extra"] as const) {
        for (const v of SCHEMA_AI[k]) {
          const layer = aiLayers({ ...DEFAULT_AI, shape, eyes: "big", mouth: "tongue", [k]: v })[k];
          if (layer && hits(face, alpha(layer))) bad.push(`${shape} x ${k}:${v}`);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 180_000);

  it("puts the face centre inside the body", () => {
    for (const shape of SCHEMA_AI.shape) {
      const s = { ...DEFAULT_AI, shape, fill: "white" };
      const f = aiFace(s), b = alpha(aiLayers(s).body);
      expect(b[(f.ey >> 1) * N + (f.x >> 1)], shape).toBe(1);
      expect(b[(f.my >> 1) * N + (f.x >> 1)], shape).toBe(1);
    }
  });
});

describe("tool avatar", () => {
  it("keeps the face off the object's ink lines and inside it", () => {
    const bad: string[] = [];
    for (const object of SCHEMA_TOOL.object)
      for (const eyes of WORST_EYES)
        for (const mouth of WORST_MOUTH) {
          const s = { ...DEFAULT_TOOL, object, eyes, mouth };
          const l = toolLayers(s);
          const face = alpha(l.eyes + l.mouth);
          if (!inside(alpha(l.body), face) || hits(face, dark(l.body), 2)) bad.push(`${object} x ${eyes} x ${mouth}`);
        }
    expect(bad).toEqual([]);
  });

  it("keeps extras off the face", () => {
    const bad: string[] = [];
    // Blush sits beside the eyes, so it depends on every object's face spot; the corner stickers do not.
    const cases = SCHEMA_TOOL.object.flatMap((object) => [[object, "blush"]]).concat(
      ["bell", "star", "cloud"].flatMap((object) => SCHEMA_TOOL.extra.filter((e) => e !== "blush").map((e) => [object, e])),
    );
    for (const [object, extra] of cases) {
      const l = toolLayers({ ...DEFAULT_TOOL, object, eyes: "big", mouth: "tongue", extra });
      if (hits(alpha(l.eyes + l.mouth), alpha(l.extra))) bad.push(`${object} x ${extra}`);
    }
    expect(bad).toEqual([]);
  });

  it("has a face centre on every object", () => {
    for (const object of SCHEMA_TOOL.object) {
      const f = toolFace({ ...DEFAULT_TOOL, object });
      expect(f.ey).toBeGreaterThan(0);
    }
  });
});
