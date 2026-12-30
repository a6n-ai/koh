import { TILT, humanLayers } from "./human";
import { rotateOf } from "./pose";
import { isHex } from "./color";
import { GRADIENTS, aiFace, toolFace, toolLayers } from "./mascot";
import { BGS, DEFAULTS, DEFS, SCHEMA, aiSVG, humanSVG, pickRandom, rng, toolSVG } from "./parts";

export type Mode = "trio" | "human" | "ai" | "tool";
export type Family = Exclude<Mode, "trio">;
export type AvatarState = Record<Family, Record<string, string>>;

export const schema = SCHEMA as Record<Family, Record<string, string[]>>;
export { BGS };
export { HAIR_TAGS, type HairTag } from "./human";

import { hash } from "./parts";

// Share codes are option indexes in schema order, so any schema change can change what a stored code draws.
// Cached renders (KV, browsers) are keyed by this, so they cannot outlive the drawing they were made from.
// RENDER changes whenever the drawing changes without the schema changing (for example the line style), so caches reset.
const RENDER = "smooth1";
export const ART_VERSION = hash(RENDER + JSON.stringify(SCHEMA)).toString(36);

export const defaultState = (): AvatarState => structuredClone(DEFAULTS);

export function shuffle(seed: string): AvatarState {
  const r = rng(seed);
  const state = defaultState();
  for (const f of Object.keys(schema) as Family[]) {
    for (const k of Object.keys(schema[f])) state[f][k] = pickRandom(r, f, k, schema[f][k]);
  }
  return state;
}

// Backgrounds are a preset, a gradient name (grad0 to grad7, shared with the AI fills) or any picked #rrggbb.
export const bgFill = (bg: string) => (/^grad[0-7]$/.test(bg) ? `url(#kg${bg.slice(4)})` : bg);
export const bgCss = (bg: string) => {
  if (bg === "transparent") return "#fff";
  const g = /^grad([0-7])$/.exec(bg);
  return g ? `linear-gradient(135deg, ${GRADIENTS[+g[1]][0]}, ${GRADIENTS[+g[1]][1]})` : bg;
};

const parts = { human: humanSVG, ai: aiSVG, tool: toolSVG } as const;

// Long hair and hats reach the edge of the canvas; shrink the figure so it sits inside a round crop.
// The pose tilts the head inside the frame.
const FIT = (inner: string, pose?: string) => `<g transform="translate(256 262) scale(0.78) translate(-256 -285)"><g transform="${rotateOf(pose)}">${inner}</g></g>`;

export function svgOf(mode: Mode, state: AvatarState, bg: string): string {
  if (mode !== "trio") {
    const back = bg === "transparent" ? "" : `<rect width="512" height="512" fill="${bgFill(bg)}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${DEFS}${back}${FIT(parts[mode](state[mode]), state[mode].pose)}</svg>`;
  }
  const back = bg === "transparent" ? "" : `<rect width="1536" height="512" fill="${bgFill(bg)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 512" width="1536" height="512">${DEFS}${back}<g>${FIT(humanSVG(state.human), state.human.pose)}</g><g transform="translate(512 0)">${FIT(aiSVG(state.ai), state.ai.pose)}</g><g transform="translate(1024 0)">${FIT(toolSVG(state.tool), state.tool.pose)}</g></svg>`;
}

const MOTION = `<style>.bob{animation:koh-bob 3.4s ease-in-out infinite}.blink{transform-box:fill-box;transform-origin:center;animation:koh-blink 4.6s infinite}@keyframes koh-bob{50%{transform:translateY(-7px)}}@keyframes koh-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}@media (prefers-reduced-motion:reduce){.bob,.blink{animation:none}}</style>`;

// The same drawing with a slow idle bob and a blink. The motion is plain CSS inside the SVG, so it plays in an <img> tag.
export function animatedSvg(f: Family, state: AvatarState, bg: string): string {
  const eyes = (e: string) => (e ? `<g class="blink">${e}</g>` : "");
  let art: string;
  if (f === "human") {
    const l = humanLayers(state.human);
    art = `<g transform="${TILT}">${l.hairBack}${l.ears}${l.face}${l.mouth}${l.hairFront}${l.brows}${eyes(l.eyes)}${l.nose}${l.eyewear}${l.arms}${l.accessory}</g>`;
  } else if (f === "ai") {
    art = aiSVG(state.ai, eyes);
  } else {
    const l = toolLayers(state.tool);
    art = l.body + eyes(l.eyes) + l.mouth + l.extra;
  }
  const back = bg === "transparent" ? "" : `<rect width="512" height="512" fill="${bgFill(bg)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${DEFS}${MOTION}${back}<g class="bob">${FIT(art, state[f].pose)}</g></svg>`;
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

export const PNG_SIZES = [16, 32, 64, 128, 256, 512, 1024, 2048];

export function downloadPng(mode: Mode, svg: string, size = 1024) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = mode === "trio" ? size * 3 : size;
    cv.height = size;
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    cv.toBlob((b) => b && download(`a6n-${mode}-${size}.png`, b));
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

// Square crops around each feature's zone, so a tile shows the part on its own.
const HUMAN_CROPS: Record<string, string> = {
  skin: "60 92 392 392",
  ears: "30 100 452 452",
  eyes: "171 187 170 170",
  brows: "171 131 170 170",
  eyewear: "130 160 252 252",
  nose: "208 278 104 104",
  mouth: "140 290 220 220",
  hair: "20 10 472 472",
  accessory: "20 10 472 472",
  pose: "20 10 472 472",
};
const TILE_LAYERS: Record<string, ("hairBack" | "ears" | "face" | "hairFront" | "eyes" | "brows" | "eyewear" | "arms" | "nose" | "mouth" | "accessory")[]> = {
  skin: ["ears", "face"],
  ears: ["ears", "face"],
  hair: ["hairBack", "ears", "face", "hairFront"],
  eyes: ["eyes"],
  brows: ["brows"],
  eyewear: ["eyewear", "arms"],
  nose: ["nose"],
  mouth: ["mouth"],
  accessory: ["accessory"],
};

export function cropOf(f: Family, key: string, s: AvatarState): string | undefined {
  if (f === "human") return HUMAN_CROPS[key];
  const face = f === "ai" ? aiFace() : toolFace(s.tool);
  // A Gaze tile is small enough to show whole, which also shows the eyes against their shape.
  if (f === "ai") return "30 30 452 452";
  if (key === "eyes") return `${face.x - 90} ${face.ey - 90} 180 180`;
  if (key === "mouth") return `${face.x - 90} ${face.my - 90} 180 180`;
  if (key === "nose") return `${face.x - 90} ${face.ny - 90} 180 180`;
  return "30 30 452 452";
}

export function partSvg(f: Family, s: AvatarState, viewBox = "0 0 512 512"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${DEFS}<g transform="${rotateOf(s[f].pose)}">${parts[f](s[f])}</g></svg>`;
}

export function tileSvg(f: Family, key: string, value: string, s: AvatarState): string {
  // A tile shows one part straight on, so the head pose of the current avatar does not shift it, except in the pose tiles.
  const next = { ...s, [f]: { ...s[f], pose: key === "pose" ? value : "none", [key]: value } };
  const layers = f === "human" ? TILE_LAYERS[key] : undefined;
  if (!layers) return partSvg(f, next, cropOf(f, key, next));
  const l = humanLayers(next.human);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cropOf(f, key, next)}">${DEFS}<g transform="${TILT}">${layers.map((k) => l[k]).join("")}</g></svg>`;
}

export const previewSvg = (f: Family, s: AvatarState) => svgOf(f, s, "transparent");

export const randomOf = (f: Family, key: string) => pickRandom(Math.random, f, key, schema[f][key]);

const FAMILIES: Family[] = ["human", "ai", "tool"];
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Colour keys also take any #rrggbb from the picker. A custom colour is written as "-" in the option run and its six
// hex digits are appended after a "." in the order they occur, so codes without custom colours keep their old shape.
export const COLOR_KEYS: Record<string, string[]> = { human: ["skin", "hairFill"], ai: ["fill"], tool: ["accent"] };
export { isHex };
export const takesColor = (f: Family, k: string) => !!COLOR_KEYS[f]?.includes(k);

// Categories added after codes were already shared. Their characters go at the end of the code, so a code made before
// them (shorter by TAIL.length) still decodes and reads them as "none".
const TAIL: [Family, string][] = [["ai", "nose"], ["human", "pose"], ["ai", "pose"], ["tool", "pose"], ["human", "hairPage"], ["ai", "spacing"]];
// Every family shares one code, so a removed category keeps its position: written as 0 and skipped when read.
const GONE = ["nose", "mouth", "top", "side", "extra", "accent"];
const isGone = (f: Family, k: string) => f === "ai" && GONE.includes(k);
// The order AI categories were added to codes in.
const AI_SLOTS = ["shape", "fill", "eyes", "mouth", "top", "side", "extra", "accent"];
const isTail = (f: Family, k: string) => TAIL.some(([tf, tk]) => tf === f && tk === k);
const ORDER: [Family, string][] = [
  ...FAMILIES.flatMap((f) => (f === "ai" ? AI_SLOTS : Object.keys(schema[f]).filter((k) => !isTail(f, k))).map((k): [Family, string] => [f, k])),
  ...TAIL,
];

export function encode(family: Family, s: AvatarState, bg: string): string {
  const bgCustom = !BGS.includes(bg) && isHex(bg);
  let out = family[0] + (bgCustom ? "-" : DIGITS[BGS.indexOf(bg)]);
  let custom = bgCustom ? bg.slice(1) : "";
  for (const [f, k] of ORDER) {
    // Hair has more options than one character holds; its page is written here. Codes without it read as page 0.
    if (k === "hairPage") {
      out += DIGITS[Math.floor(schema.human.hair.indexOf(s.human.hair) / DIGITS.length)];
      continue;
    }
    if (isGone(f, k)) {
      out += DIGITS[0];
      continue;
    }
    const i = schema[f][k].indexOf(s[f][k]);
    if (i < 0 && takesColor(f, k) && isHex(s[f][k])) {
      out += "-";
      custom += s[f][k].slice(1);
    } else out += DIGITS[i % DIGITS.length];
  }
  return custom ? `${out}.${custom}` : out;
}

export function decode(raw: string | undefined): { family: Family; state: AvatarState; bg: string } | null {
  const [code, custom = ""] = (raw ?? "").split(".");
  // A code made before some tail categories existed is shorter by that many characters; the missing ones read as "none".
  const present = code.length - 2;
  if (present < ORDER.length - TAIL.length || present > ORDER.length) return null;
  const family = FAMILIES.find((f) => f[0] === code[0]);
  const bgCustom = code[1] === "-" ? `#${custom.slice(0, 6)}` : undefined;
  let c = bgCustom ? 6 : 0;
  const bg = bgCustom ?? BGS[DIGITS.indexOf(code[1])];
  if (!family || bg === undefined || (bgCustom !== undefined && !isHex(bgCustom))) return null;
  const state = defaultState();
  let i = 2;
  for (const [j, [f, k]] of ORDER.entries()) {
    if (j >= present) continue;
    if (k === "hairPage") {
      const page = DIGITS.indexOf(code[i++]);
      if (page < 0) return null;
      if (page) state.human.hair = schema.human.hair[schema.human.hair.indexOf(state.human.hair) + page * DIGITS.length];
      if (!state.human.hair) return null;
      continue;
    }
    // A removed category may still hold a custom colour; step over its digits so later colours line up.
    if (isGone(f, k)) {
      if (code[i++] === "-") c += 6;
      continue;
    }
    let v: string | undefined;
    if (code[i++] === "-" && takesColor(f, k)) {
      v = `#${custom.slice(c, c + 6)}`;
      c += 6;
      if (!isHex(v)) return null;
    } else {
      const options = schema[f][k];
      // Codes made before the Gaze look hold AI indexes past the new lists; wrap them so those links still draw.
      const at = DIGITS.indexOf(code[i - 1]);
      v = options[f === "ai" && at >= 0 ? at % options.length : at];
    }
    if (v === undefined) return null;
    state[f][k] = v;
  }
  if (c !== custom.length) return null;
  return { family, state, bg };
}
