import { INK, SNOWFLAKE } from "./human";
import { POSES_MASCOT } from "./pose";
import { GAZE_COLOURS, GAZE_EYE_Y, GAZE_EYES, GAZE_SHAPES, GAZE_SPACING, gazeSvg } from "./gaze";
import { LUCIDE } from "./lucide-tools";

type Opts = Record<string, string>;

export const ACCENTS = ["#f2b632", "#e8553a", "#59a5ff", "#12c95c", "#ff7aa8", "#00c8e0", "#ff9a3c", "#b99cff", "#c4f000", "#7ee081", "#ffb3c7", "#a0e7e5"];

// Light-to-light pairs so the ink face stays readable on every gradient.
export const GRADIENTS: [string, string][] = [
  ["#b99cff", "#ff7aa8"], ["#ffd84f", "#ff7aa8"], ["#a0e7e5", "#59a5ff"], ["#d7ff4a", "#a0e7e5"],
  ["#ffd1a8", "#ff9a3c"], ["#7ee081", "#00c8e0"], ["#b99cff", "#a0e7e5"], ["#f2b632", "#ff7aa8"],
];
export const GRADIENT_KEYS = GRADIENTS.map((_, i) => `grad${i}`);
export const GRAD_DEFS = GRADIENTS.map(([a, b], i) => `<linearGradient id="kg${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("");

const FILLS: Record<string, string> = {
  white: "#fff",
  halftone: "url(#hs)",
  dense: "url(#ht)",
  ...Object.fromEntries(GRADIENT_KEYS.map((k, i) => [k, `url(#kg${i})`])),
};
const XMAS_RED = "#e5303a";
const XMAS_GREEN = "#1f9d55";
const line = (w = 8) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const solid = (fill: string, w = 8) => `fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

const spiral = (cx: number, cy: number, r: number) => {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * Math.PI * 6.4;
    const rr = (r * i) / 40;
    return `${(cx + Math.cos(t) * rr).toFixed(1)} ${(cy + Math.sin(t) * rr).toFixed(1)}`;
  });
  return `<path d="M${pts.join(" L")}" ${line(4.5)}/>`;
};

export const EYES: Record<string, (x: number, y: number) => string> = {
  none: () => "",
  dot: (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="${INK}"/>`,
  big: (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="${x + 3}" cy="${y + 2}" r="9" fill="${INK}"/>`,
  happy: (x, y) => `<path d="M${x - 17} ${y + 7} Q${x} ${y - 16} ${x + 17} ${y + 7}" ${line(7)}/>`,
  closed: (x, y) => `<path d="M${x - 17} ${y - 4} Q${x} ${y + 14} ${x + 17} ${y - 4}" ${line(7)}/>`,
  lid: (x, y) => `<circle cx="${x}" cy="${y + 2}" r="14" fill="${INK}"/><path d="M${x - 21} ${y - 10} H${x + 21}" ${line(6)}/>`,
  slit: (x, y) => `<rect x="${x - 18}" y="${y - 4}" width="36" height="9" rx="4.5" fill="${INK}"/>`,
  spiral: (x, y) => spiral(x, y, 20),
  dash: (x, y) => `<path d="M${x - 16} ${y} H${x + 16}" ${line(8)}/>`,
};
export const EYE_KEYS = ["none", "dot", "big", "happy", "closed", "lid", "slit", "spiral", "dash", "wink"];


function eyePair(kind: string, cx: number, y: number, gap: number) {
  if (kind === "none") return "";
  if (kind === "wink") return EYES.dot(cx - gap, y) + EYES.happy(cx + gap, y);
  return EYES[kind](cx - gap, y) + EYES[kind](cx + gap, y);
}

const MOUTHS: Record<string, (x: number, y: number) => string> = {
  none: () => "",
  smile: (x, y) => `<path d="M${x - 22} ${y - 4} Q${x} ${y + 20} ${x + 22} ${y - 4}" ${line(7)}/>`,
  flat: (x, y) => `<path d="M${x - 18} ${y} H${x + 18}" ${line(7)}/>`,
  o: (x, y) => `<ellipse cx="${x}" cy="${y + 2}" rx="9" ry="11" fill="${INK}"/>`,
  grin: (x, y) => `<path d="M${x - 24} ${y - 6} H${x + 24} Q${x + 20} ${y + 18} ${x} ${y + 18} Q${x - 20} ${y + 18} ${x - 24} ${y - 6}Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M${x} ${y - 6} V${y + 17}" ${line(4)}/>`,
  smirk: (x, y) => `<path d="M${x - 18} ${y + 4} Q${x + 4} ${y + 12} ${x + 22} ${y - 6}" ${line(7)}/>`,
  tongue: (x, y) => `<path d="M${x - 22} ${y - 4} Q${x} ${y + 18} ${x + 22} ${y - 4}" ${line(7)}/><path d="M${x - 2} ${y + 10} V${y + 22} Q${x + 8} ${y + 28} ${x + 14} ${y + 18} V${y + 6}" fill="#ff8aa8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
};
export const MOUTH_KEYS = Object.keys(MOUTHS);

const star = (x: number, y: number, s: number, fill: string) =>
  `<path d="M0 -16 L5 -5 L16 0 L5 5 L0 16 L-5 5 L-16 0 L-5 -5Z" transform="translate(${x} ${y}) scale(${s})" ${solid(fill, 4 / s)}/>`;
const heartPath = "M0 18 C-34 -6 -22 -30 0 -14 C22 -30 34 -6 0 18Z";

const flake = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})" ${line(4 / k)}>${SNOWFLAKE}</g>`;
const FLOATS: Record<string, (c: string) => string> = {
  sparks: (c) => star(442, 96, 1.5, c) + star(78, 132, 1, c),
  hearts: (c) => `<path d="${heartPath}" transform="translate(440 100) scale(1.2)" ${solid(c, 6)}/><path d="${heartPath}" transform="translate(76 130) scale(.8)" ${solid(c, 7)}/>`,
  sweat: () => `<path d="M440 70 Q420 104 440 120 Q462 104 440 70Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
  bubble: () => `<g transform="translate(430 96)"><rect x="-44" y="-30" width="88" height="58" rx="22" fill="#fff" stroke="${INK}" stroke-width="7"/><path d="M-14 28 L-24 48 L8 28" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><g fill="${INK}"><circle cx="-18" cy="0" r="5"/><circle cx="0" cy="0" r="5"/><circle cx="18" cy="0" r="5"/></g></g>`,
  snow: () => flake(442, 96, 2) + flake(76, 132, 1.5) + flake(430, 190, 1.1),
  holly: () =>
    `<g transform="translate(436 112)"><path d="M0 0 C-28 -22 -22 -50 4 -54 C6 -28 22 -16 0 0Z" fill="${XMAS_GREEN}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M0 0 C30 -8 46 -32 34 -52 C14 -46 -4 -28 0 0Z" fill="${XMAS_GREEN}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><g fill="${XMAS_RED}" stroke="${INK}" stroke-width="6"><circle cx="-10" cy="8" r="11"/><circle cx="12" cy="12" r="11"/><circle cx="2" cy="-6" r="11"/></g></g>`,
  question: () => `<g ${line(8)}><path d="M410 90 Q410 62 436 62 Q462 62 462 88 Q462 106 440 114 V124"/></g><circle cx="440" cy="148" r="6" fill="${INK}"/>`,
};

const blush = (cx: number, ey: number, gap: number) =>
  [-1, 1].map((d) => `<ellipse cx="${cx + d * (gap + 48)}" cy="${ey + 30}" rx="14" ry="9" fill="url(#htl)"/>`).join("");

export const SCHEMA_AI: Record<string, string[]> = {
  shape: GAZE_SHAPES,
  fill: GAZE_COLOURS,
  eyes: GAZE_EYES,
  spacing: GAZE_SPACING,
  pose: POSES_MASCOT,
};
export const DEFAULT_AI: Opts = { shape: "egg", fill: "#9cc8fb", eyes: "beans", spacing: "normal", pose: "none" };

export const aiSVG = (s: Opts, wrapEyes?: (eyes: string) => string) => gazeSvg(s as { shape: string; eyes: string; spacing: string }, s.fill, wrapEyes);
export const aiFace = () => ({ x: 256, ey: GAZE_EYE_Y, ny: GAZE_EYE_Y, my: GAZE_EYE_Y });

type Obj = { body: (c: string) => string; ey: number; gap: number; dy?: number; fx?: number };
const P = (d: string, c: string, w = 8) => `<path d="${d}" ${solid(c, w)}/>`;
const starPoints = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 ? 90 : 178;
  return `${(256 + Math.cos(a) * r).toFixed(0)} ${(290 + Math.sin(a) * r).toFixed(0)}`;
});
const OBJECTS: Record<string, Obj> = {
  chat: { body: (c) => P("M150 120 H362 Q432 120 432 190 V290 Q432 360 362 360 H300 L236 428 V360 H150 Q80 360 80 290 V190 Q80 120 150 120Z", c), ey: 230, gap: 58, dy: 50 },
  bell: { body: (c) => P("M256 92 C170 92 140 170 140 260 C140 330 110 350 100 384 H412 C402 350 372 330 372 260 C372 170 342 92 256 92Z", c) + `<circle cx="256" cy="412" r="26" ${solid(c)}/>`, ey: 250, gap: 52, dy: 50 },
  book: { body: (c) => `<rect x="130" y="96" width="252" height="336" rx="20" ${solid(c)}/><path d="M176 96 V432" ${line(8)}/><path d="M382 120 V404" ${line(5)}/>`, ey: 250, gap: 38, dy: 50, fx: 280 },
  calendar: { body: (c) => `<rect x="100" y="130" width="312" height="298" rx="30" ${solid(c)}/><rect x="124" y="214" width="264" height="190" rx="10" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M180 100 V160 M332 100 V160" ${line(18)}/>`, ey: 284, gap: 54, dy: 50 },
  envelope: { body: (c) => `<rect x="80" y="150" width="352" height="240" rx="28" ${solid(c)}/><path d="M92 168 L256 276 L420 168" ${line(8)}/>`, ey: 300, gap: 48, dy: 38 },
  timer: { body: (c) => `<circle cx="256" cy="288" r="158" ${solid(c)}/><path d="M226 100 H286" ${line(18)}/><path d="M256 104 V126" ${line(10)}/><path d="M386 162 L412 136" ${line(14)}/>`, ey: 268, gap: 56, dy: 52 },
  bag: { body: (c) => `<path d="M120 180 H392 L416 424 H96Z" ${solid(c)}/><path d="M192 190 V150 A64 64 0 0 1 320 150 V190" ${line(10)}/>`, ey: 290, gap: 56, dy: 50 },
  pin: { body: (c) => P("M256 448 C212 388 120 326 120 232 A136 136 0 0 1 392 232 C392 326 300 388 256 448Z", c), ey: 218, gap: 52, dy: 50 },
  checklist: { body: (c) => `<rect x="120" y="108" width="272" height="332" rx="28" ${solid(c)}/><rect x="190" y="82" width="132" height="54" rx="16" fill="#fff" stroke="${INK}" stroke-width="8"/>`, ey: 246, gap: 54, dy: 52 },
  box: { body: (c) => `<rect x="100" y="150" width="312" height="278" rx="22" ${solid(c)}/><rect x="84" y="110" width="344" height="68" rx="18" fill="#fff" stroke="${INK}" stroke-width="8"/><path d="M226 110 V178 M286 110 V178" ${line(6)}/>`, ey: 290, gap: 56, dy: 52 },
  star: { body: (c) => P(`M${starPoints.join(" L")}Z`, c), ey: 282, gap: 34, dy: 40 },
  cloud: { body: (c) => P("M150 392 C70 392 60 296 128 286 C120 196 216 150 276 196 C330 150 424 190 410 276 C470 288 466 392 392 392Z", c), ey: 286, gap: 60, dy: 46 },
  heart: { body: (c) => P("M256 436 C110 336 64 240 108 168 C150 110 232 120 256 190 C280 120 362 110 404 168 C448 240 402 336 256 436Z", c), ey: 244, gap: 52, dy: 48 },
  bulb: { body: (c) => `<path d="M256 90 C170 90 120 156 120 226 C120 282 156 306 176 338 V376 H336 V338 C356 306 392 282 392 226 C392 156 342 90 256 90Z" ${solid(c)}/><rect x="190" y="376" width="132" height="44" rx="14" fill="#fff" stroke="${INK}" stroke-width="8"/>`, ey: 224, gap: 54, dy: 50 },
  search: { body: (c) => `<path d="M340 340 L426 426" ${line(36)}/><circle cx="238" cy="240" r="150" ${solid(c)}/>`, ey: 226, gap: 54, dy: 50, fx: 238 },
};
for (const [name, o] of Object.entries(LUCIDE)) {
  OBJECTS[name] = {
    body: (c) => `<g transform="translate(52 72) scale(17)" fill="${c}" stroke="${INK}" stroke-width="0.47" stroke-linecap="round" stroke-linejoin="round">${o.inner}</g>`,
    ey: o.ey,
    gap: o.gap,
    dy: 50,
    fx: o.fx,
  };
}
export const OBJECT_KEYS = Object.keys(OBJECTS);
export const TOOL_EXTRAS = ["none", "blush", "sparkle", "sweat", "shadow", "hearts", "bubble", "snow", "holly"];
export const SCHEMA_TOOL: Record<string, string[]> = {
  object: OBJECT_KEYS,
  accent: ACCENTS,
  fill: ["accent", ...GRADIENT_KEYS],
  eyes: EYE_KEYS,
  mouth: MOUTH_KEYS,
  extra: TOOL_EXTRAS,
  pose: POSES_MASCOT,
};
export const DEFAULT_TOOL: Opts = { object: "bell", accent: "#f2b632", fill: "accent", eyes: "none", mouth: "none", extra: "none", pose: "none" };

export function toolLayers(s: Opts) {
  const o = OBJECTS[s.object];
  const fx = o.fx ?? 256;
  let extra = "";
  if (s.extra === "blush") extra = blush(fx, o.ey, o.gap);
  else if (s.extra === "sparkle") extra = FLOATS.sparks(s.accent);
  else if (s.extra === "shadow") extra = `<ellipse cx="256" cy="476" rx="130" ry="12" fill="url(#hs)"/>`;
  else if (s.extra === "hearts") extra = FLOATS.hearts(s.accent);
  else extra = FLOATS[s.extra]?.(s.accent) ?? "";
  return {
    body: o.body(FILLS[s.fill] ?? s.accent),
    eyes: eyePair(s.eyes, fx, o.ey, o.gap),
    mouth: MOUTHS[s.mouth](fx, o.ey + (o.dy ?? 50)),
    extra,
  };
}
export const toolSVG = (s: Opts) => {
  const l = toolLayers(s);
  return l.body + l.eyes + l.mouth + l.extra;
};
export const toolFace = (s: Opts) => {
  const o = OBJECTS[s.object];
  return { x: o.fx ?? 256, ey: o.ey, ny: o.ey + 24, my: o.ey + (o.dy ?? 50) };
};
