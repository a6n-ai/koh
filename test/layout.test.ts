import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it } from "vitest";
import { DEFS } from "../src/lib/parts";
import { DEFAULT_HUMAN, MOUTH_BIG, SCHEMA_HUMAN, SOLID_LENS, WIDE_EYES, humanLayers } from "../src/lib/human";

const N = 512;
const GAP = 3;
type Mask = { px: Uint8Array; box: [number, number, number, number] | null };

function raster(inner: string): Mask {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">${DEFS}${inner}</svg>`;
  const { pixels } = new Resvg(svg).render();
  const px = new Uint8Array(N * N);
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (pixels[(y * N + x) * 4 + 3] > 60) {
        px[y * N + x] = 1;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { px, box: x1 < 0 ? null : [x0, y0, x1, y1] };
}

function dilate(m: Mask, r: number): Mask {
  if (!m.box) return m;
  const tmp = new Uint8Array(N * N), out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (m.px[y * N + x]) for (let d = -r; d <= r; d++) if (x + d >= 0 && x + d < N) tmp[y * N + x + d] = 1;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (tmp[y * N + x]) for (let d = -r; d <= r; d++) if (y + d >= 0 && y + d < N) out[(y + d) * N + x] = 1;
  const [a, b, c, e] = m.box;
  return { px: out, box: [Math.max(0, a - r), Math.max(0, b - r), Math.min(N - 1, c + r), Math.min(N - 1, e + r)] };
}

const touches = (a: Mask, b: Mask) => {
  if (!a.box || !b.box) return false;
  const x0 = Math.max(a.box[0], b.box[0]), x1 = Math.min(a.box[2], b.box[2]);
  const y0 = Math.max(a.box[1], b.box[1]), y1 = Math.min(a.box[3], b.box[3]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (a.px[y * N + x] && b.px[y * N + x]) return true;
  return false;
};

type Layer = "hairFront" | "brows" | "eyes" | "eyewear" | "nose" | "mouth" | "accessory";
const KEY: Record<Layer, string> = { hairFront: "hair", brows: "brows", eyes: "eyes", eyewear: "eyewear", nose: "nose", mouth: "mouth", accessory: "accessory" };

const cache = new Map<string, { raw: Mask; fat: Mask }>();
function get(layer: Layer, v: string) {
  const id = `${layer}:${v}`;
  if (!cache.has(id)) {
    const raw = raster(humanLayers({ ...DEFAULT_HUMAN, [KEY[layer]]: v })[layer]);
    cache.set(id, { raw, fat: dilate(raw, GAP) });
  }
  return cache.get(id)!;
}
const options = (l: Layer) => SCHEMA_HUMAN[KEY[l]];

const SLOTS: Partial<Record<Layer, [number, number, number, number]>> = {
  brows: [160, 196, 352, 232],
  eyes: [176, 244, 336, 300],
  eyewear: [165, 234, 347, 312],
  nose: [220, 266, 292, 364],
};

describe("every part stays in its zone", () => {
  for (const layer of Object.keys(SLOTS) as Layer[]) {
    it(layer, () => {
      const [sx0, sy0, sx1, sy1] = SLOTS[layer]!;
      const bad = options(layer).filter((v) => {
        const b = get(layer, v).raw.box;
        return b && (b[0] < sx0 || b[1] < sy0 || b[2] > sx1 || b[3] > sy1);
      });
      expect(bad).toEqual([]);
    });
  }

  it("mouths and small facial hair stay below the nose", () => {
    const bad = options("mouth").filter((v) => {
      const b = get("mouth", v).raw.box;
      return b && !MOUTH_BIG.has(v) && (b[1] < 364 || b[0] < 190 || b[2] > 310 || b[3] > 416);
    });
    expect(bad).toEqual([]);
  });

  it("front hair never drops into the feature columns", () => {
    const bad = options("hairFront").filter((v) => {
      const { px } = get("hairFront", v).raw;
      for (let y = 214; y < N; y++) for (let x = 165; x <= 347; x++) if (px[y * N + x]) return true;
      return false;
    });
    expect(bad).toEqual([]);
  });
});

const PAIRS: [Layer, Layer][] = [
  ["hairFront", "brows"], ["hairFront", "eyes"], ["hairFront", "eyewear"], ["hairFront", "nose"], ["hairFront", "mouth"],
  ["brows", "eyewear"], ["brows", "eyes"], ["brows", "nose"], ["eyes", "nose"], ["eyes", "eyewear"],
  ["nose", "eyewear"], ["nose", "mouth"], ["nose", "accessory"], ["eyewear", "accessory"], ["eyewear", "mouth"],
  ["mouth", "accessory"], ["eyes", "accessory"], ["brows", "accessory"]
];

describe("no two features touch", () => {
  for (const [a, b] of PAIRS) {
    it(`${a} / ${b}`, () => {
      const hits: string[] = [];
      for (const va of options(a)) {
        const A = get(a, va);
        for (const vb of options(b)) {
          if (a === "eyes" && b === "eyewear") continue;
          if (a === "eyes" && b === "nose" && va === "mask") continue;
          if (a === "mouth" && b === "accessory" && MOUTH_BIG.has(va) && vb === "spots") continue;
          if (b === "eyes" && a === "eyewear") continue;
          const B = get(b, vb);
          if (touches(A.fat, B.raw)) hits.push(`${va} x ${vb}`);
        }
      }
      expect(hits).toEqual([]);
    });
  }

  it("eyes sit inside round, square and cat glasses without touching the rim", () => {
    const hits: string[] = [];
    for (const g of SCHEMA_HUMAN.eyewear.filter((v) => v !== "none" && !SOLID_LENS.has(v) && v !== "heart")) {
      for (const e of SCHEMA_HUMAN.eyes.filter((v) => !WIDE_EYES.has(v))) if (touches(get("eyewear", g).fat, get("eyes", e).raw)) hits.push(`${g} x ${e}`);
    }
    expect(hits).toEqual([]);
  });
});
