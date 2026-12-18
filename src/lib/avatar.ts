import { BGS, DEFAULTS, DEFS, SCHEMA, VIBRANT, aiSVG, humanSVG, pick, rng, toolSVG } from "./parts";

export type Mode = "trio" | "human" | "ai" | "tool";
export type Family = Exclude<Mode, "trio">;
export type AvatarState = Record<Family, Record<string, string>>;

export const schema = SCHEMA as Record<Family, Record<string, string[]>>;
export { BGS };

export const defaultState = (): AvatarState => structuredClone(DEFAULTS);

export function shuffle(seed: string): AvatarState {
  const r = rng(seed);
  const state = defaultState();
  for (const f of Object.keys(schema) as Family[]) {
    for (const k of Object.keys(schema[f])) state[f][k] = pick(r, schema[f][k]);
  }
  const h = state.human;
  if (h.eyewear === "sunglasses") h.brows = "none";
  if (h.facialHair === "moustache") h.mouth = "tiny";
  // keep the trio vibrant: AI and tool never share a colour
  if (state.ai.color === state.tool.color) {
    state.tool.color = VIBRANT[(VIBRANT.indexOf(state.tool.color) + 3) % VIBRANT.length];
  }
  return state;
}

const parts = { human: humanSVG, ai: aiSVG, tool: toolSVG } as const;

export function svgOf(mode: Mode, state: AvatarState, bg: string): string {
  if (mode !== "trio") {
    const back = bg === "transparent" ? "" : `<rect width="512" height="512" fill="${bg}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${DEFS}${back}${parts[mode](state[mode])}</svg>`;
  }
  const back = bg === "transparent" ? "" : `<rect width="1536" height="512" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 512" width="1536" height="512">${DEFS}${back}<g>${humanSVG(state.human)}</g><g transform="translate(512 0)">${aiSVG(state.ai)}</g><g transform="translate(1024 0)">${toolSVG(state.tool)}</g></svg>`;
}

export const label = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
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
const HUMAN_CROPS: Record<string, string> = {
  hair: "80 10 352 330",
  eyes: "150 215 212 100",
  brows: "150 185 212 100",
  eyewear: "130 215 252 100",
  nose: "200 225 112 140",
  mouth: "170 350 172 80",
  facialHair: "110 300 292 180",
  accessory: "100 280 312 100",
};

export const cropOf = (f: Family, key: string) => (f === "human" ? HUMAN_CROPS[key] : undefined);

export function partSvg(f: Family, s: AvatarState, viewBox = "0 0 512 512"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${DEFS}${parts[f](s[f])}</svg>`;
}

export function tileSvg(f: Family, key: string, value: string, s: AvatarState): string {
  return partSvg(f, { ...s, [f]: { ...s[f], [key]: value } }, cropOf(f, key));
}

export const previewSvg = (f: Family, s: AvatarState) => svgOf(f, s, "transparent");

export const randomOf = (f: Family, key: string) => pick(Math.random, schema[f][key]);

const FAMILIES: Family[] = ["human", "ai", "tool"];
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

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
