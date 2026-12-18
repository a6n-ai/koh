import { DEFAULTS, DEFS, SCHEMA, VIBRANT, aiSVG, humanSVG, pick, rng, toolSVG } from "./parts";

export type Mode = "trio" | "human" | "ai" | "tool";
export type Family = Exclude<Mode, "trio">;
export type AvatarState = Record<Family, Record<string, string>>;

export const schema = SCHEMA as Record<Family, Record<string, string[]>>;
export { BGS } from "./parts";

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
