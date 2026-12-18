import { TILT, humanLayers } from "./human";
import { BGS, DEFAULTS, DEFS, SCHEMA, VIBRANT, aiSVG, humanSVG, pick, rng, toolSVG } from "./parts";

export type Mode = "trio" | "human" | "ai" | "tool";
export type Family = Exclude<Mode, "trio">;
export type AvatarState = Record<Family, Record<string, string>>;

export const schema = SCHEMA as Record<Family, Record<string, string[]>>;
export { BGS };
export { HAIR_TAGS, type HairTag } from "./human";

export const defaultState = (): AvatarState => structuredClone(DEFAULTS);

export function shuffle(seed: string): AvatarState {
  const r = rng(seed);
  const state = defaultState();
  for (const f of Object.keys(schema) as Family[]) {
    for (const k of Object.keys(schema[f])) state[f][k] = pick(r, schema[f][k]);
  }
  // keep the trio vibrant: AI and tool never share a colour
  if (state.ai.color === state.tool.color) {
    state.tool.color = VIBRANT[(VIBRANT.indexOf(state.tool.color) + 3) % VIBRANT.length];
  }
  return state;
}

const parts = { human: humanSVG, ai: aiSVG, tool: toolSVG } as const;

// Long hair and hats reach the edge of the canvas; shrink the figure so it sits inside a round crop.
const FIT = (inner: string) => `<g transform="translate(256 262) scale(0.78) translate(-256 -285)">${inner}</g>`;

export function svgOf(mode: Mode, state: AvatarState, bg: string): string {
  if (mode !== "trio") {
    const back = bg === "transparent" ? "" : `<rect width="512" height="512" fill="${bg}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${DEFS}${back}${mode === "human" ? FIT(parts.human(state.human)) : parts[mode](state[mode])}</svg>`;
  }
  const back = bg === "transparent" ? "" : `<rect width="1536" height="512" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 512" width="1536" height="512">${DEFS}${back}<g>${FIT(humanSVG(state.human))}</g><g transform="translate(512 0)">${aiSVG(state.ai)}</g><g transform="translate(1024 0)">${toolSVG(state.tool)}</g></svg>`;
}

const LABELS: Record<string, string> = { skin: "Skin tone", accessory: "Accessories" };
export const label = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
export const familyLabel = (f: string) => (f === "ai" ? "AI" : label(f));

function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const downloadSvg = (mode: Mode, svg: string) =>
  download(`a6n-${mode}.svg`, new Blob([svg], { type: "image/svg+xml" }));

export function downloadPng(mode: Mode, svg: string) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = mode === "trio" ? 1536 : 1024;
    cv.height = mode === "trio" ? 512 : 1024;
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    cv.toBlob((b) => b && download(`a6n-${mode}.png`, b));
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

// shortcut: only human tiles are cropped; AI and tool tiles show the whole avatar. Crop them when tiles get hard to read.
// Square crops around each feature's zone, so a tile shows the part on its own.
const HUMAN_CROPS: Record<string, string> = {
  skin: "60 92 392 392",
  eyes: "171 187 170 170",
  brows: "171 131 170 170",
  eyewear: "130 160 252 252",
  nose: "208 278 104 104",
  mouth: "140 290 220 220",
  hair: "20 10 472 472",
  accessory: "20 10 472 472",
};
const TILE_LAYERS: Record<string, ("hairBack" | "ears" | "face" | "hairFront" | "eyes" | "brows" | "eyewear" | "arms" | "nose" | "mouth" | "accessory")[]> = {
  skin: ["ears", "face"],
  hair: ["hairBack", "ears", "face", "hairFront"],
  eyes: ["eyes"],
  brows: ["brows"],
  eyewear: ["eyewear", "arms"],
  nose: ["nose"],
  mouth: ["mouth"],
  accessory: ["accessory"],
};

export const cropOf = (f: Family, key: string) => (f === "human" ? HUMAN_CROPS[key] : undefined);

export function partSvg(f: Family, s: AvatarState, viewBox = "0 0 512 512"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${DEFS}${parts[f](s[f])}</svg>`;
}

export function tileSvg(f: Family, key: string, value: string, s: AvatarState): string {
  const next = { ...s, [f]: { ...s[f], [key]: value } };
  const layers = f === "human" ? TILE_LAYERS[key] : undefined;
  if (!layers) return partSvg(f, next, cropOf(f, key));
  const l = humanLayers(next.human);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cropOf(f, key)}">${DEFS}<g transform="${TILT}">${layers.map((k) => l[k]).join("")}</g></svg>`;
}

export const previewSvg = (f: Family, s: AvatarState) => svgOf(f, s, "transparent");

export const randomOf = (f: Family, key: string) => pick(Math.random, schema[f][key]);

const FAMILIES: Family[] = ["human", "ai", "tool"];
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function encode(family: Family, s: AvatarState, bg: string): string {
  let out = family[0] + DIGITS[BGS.indexOf(bg)];
  for (const f of FAMILIES) for (const k of Object.keys(schema[f])) out += DIGITS[schema[f][k].indexOf(s[f][k])];
  return out;
}

export function decode(code: string | undefined): { family: Family; state: AvatarState; bg: string } | null {
  const total = FAMILIES.reduce((n, f) => n + Object.keys(schema[f]).length, 2);
  if (!code || code.length !== total) return null;
  const family = FAMILIES.find((f) => f[0] === code[0]);
  const bg = BGS[DIGITS.indexOf(code[1])];
  if (!family || bg === undefined) return null;
  const state = defaultState();
  let i = 2;
  for (const f of FAMILIES) {
    for (const k of Object.keys(schema[f])) {
      const v = schema[f][k][DIGITS.indexOf(code[i++])];
      if (v === undefined) return null;
      state[f][k] = v;
    }
  }
  return { family, state, bg };
}
