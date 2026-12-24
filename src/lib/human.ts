// Human face parts. Every feature draws inside its own zone so none can overlap another:
//   hair front  y <= 204      brows   y 204-228     eyes + eyewear  y 239-309
//   nose        y 290-356     mouth   y 366-410     facial hair     y >= 360
// Nothing here is traced from another product; the shapes are original.
import { isDark, isHex } from "./color";

export const INK = "#16121f";

export type HairTag = "short" | "long" | "covered";
type Human = Record<string, string>;

const EYE = { cx: 256, cy: 272, gap: 50 };
const stroke = (w = 7) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const at = (x: number, y: number, inner: string) => `<g transform="translate(${x} ${y})">${inner}</g>`;

// ---------------------------------------------------------------- eyes
const E1 = EYE.cx - EYE.gap;
const E2 = EYE.cx + EYE.gap;
const eyePair = (fn: (x: number, side: number) => string) => fn(E1, -1) + fn(E2, 1);
const dotEye = (r: number) => eyePair((x) => `<circle cx="${x}" cy="${EYE.cy}" r="${r}" fill="${INK}"/>`);
const arc = (x: number, up: boolean, w = 17, h = 11) =>
  `<path d="M${x - w} ${EYE.cy + (up ? 5 : -5)} Q${x} ${EYE.cy + (up ? -h : h)} ${x + w} ${EYE.cy + (up ? 5 : -5)}" ${stroke(6)}/>`;

// s is -1 for the left eye and 1 for the right one; the outer side is x + s.
const lidPath = (x: number, s: number, tail: number, w: number) =>
  `<path d="M${x - s * 18} ${EYE.cy - 3} Q${x} ${EYE.cy - 11} ${x + s * (18 + tail)} ${EYE.cy - 3 - tail * 0.4}" ${stroke(w)}/>`;
const pupil = (x: number, s: number, r: number) => `<circle cx="${x - s}" cy="${EYE.cy + 3}" r="${r}" fill="${INK}"/>`;

const spiral = (x: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * 3.8 * Math.PI, r = 1.5 + (i / 44) * 10.5;
    pts.push(`${(x + Math.cos(a) * r).toFixed(1)} ${(EYE.cy + 2 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<path d="M${pts.join("L")}" ${stroke(4.5)}/>`;
};

export const EYES: Record<string, () => string> = {
  none: () => "",
  spiral: () => eyePair((x) => spiral(x)),
  drop: () => eyePair((x) => `<ellipse cx="${x}" cy="${EYE.cy + 4}" rx="10" ry="14" transform="rotate(-10 ${x} ${EYE.cy + 4})" fill="${INK}"/>`),
  lid: () => eyePair((x, s) => lidPath(x, s, 0, 6.5) + pupil(x, s, 7)),
  lidTail: () => eyePair((x, s) => lidPath(x, s, 2, 6) + pupil(x, s, 7)),
  lidBold: () => eyePair((x, s) => lidPath(x, s, 0, 9) + pupil(x, s, 8)),
  lidDown: () => eyePair((x, s) => `<path d="M${x - s * 18} ${EYE.cy - 8} Q${x} ${EYE.cy - 8} ${x + s * 18} ${EYE.cy + 2}" ${stroke(6.5)}/>${pupil(x, s, 6)}`),
  lidUp: () => eyePair((x, s) => `<path d="M${x - s * 18} ${EYE.cy} Q${x} ${EYE.cy - 10} ${x + s * 18} ${EYE.cy - 10}" ${stroke(6.5)}/>${pupil(x, s, 6)}`),
  dot: () => dotEye(10),
  big: () => dotEye(14),
  small: () => dotEye(6),
  oval: () => eyePair((x) => `<ellipse cx="${x}" cy="${EYE.cy}" rx="7" ry="13" fill="${INK}"/>`),
  closed: () => eyePair((x) => arc(x, false)),
  happy: () => eyePair((x) => arc(x, true)),
  wink: () => `<circle cx="${E1}" cy="${EYE.cy}" r="10" fill="${INK}"/>${arc(E2, false)}`,
  ring: () => eyePair((x) => `<circle cx="${x}" cy="${EYE.cy}" r="14" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="${x + 2}" cy="${EYE.cy + 1}" r="6" fill="${INK}"/>`),
  sleepy: () => eyePair((x) => `<path d="M${x - 16} ${EYE.cy - 3} H${x + 16}" ${stroke(6)}/><path d="M${x - 10} ${EYE.cy + 6} H${x + 10}" ${stroke(4)}/>`),
  lashes: () => eyePair((x, s) => `${arc(x, false, 15, 9)}<path d="M${x + s * 15} ${EYE.cy - 5} l${s * 5} -6 M${x + s * 9} ${EYE.cy - 1} l${s * 11} -3" ${stroke(4.5)}/>`),
  almond: () => eyePair((x) => `<path d="M${x - 17} ${EYE.cy} Q${x} ${EYE.cy - 16} ${x + 17} ${EYE.cy} Q${x} ${EYE.cy + 14} ${x - 17} ${EYE.cy}Z" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="${x}" cy="${EYE.cy}" r="6" fill="${INK}"/>`),
  slit: () => eyePair((x) => `<path d="M${x - 14} ${EYE.cy} Q${x} ${EYE.cy - 7} ${x + 14} ${EYE.cy}" ${stroke(7)}/>`),
  arrows: () => eyePair((x) => `<path d="M${x - 9} ${EYE.cy + 9} L${x} ${EYE.cy - 7} L${x + 9} ${EYE.cy + 9} M${x} ${EYE.cy - 7} V${EYE.cy + 11}" ${stroke(5)}/>`),
  chevrons: () => eyePair((x, s) => `<path d="M${x + s * 9} ${EYE.cy - 9} L${x - s * 9} ${EYE.cy} L${x + s * 9} ${EYE.cy + 9}" ${stroke(6)}/>`),
};

// ---------------------------------------------------------------- brows (band y 204-228)
const browPair = (l: string, r: string, w: number) =>
  `<path d="${l} ${r}" ${stroke(w)}/>`;
export const BROWS: Record<string, () => string> = {
  none: () => "",
  arched: () => browPair("M166 226 Q200 200 236 222", "M276 222 Q312 200 346 226", 7),
  bold: () => browPair("M176 222 Q204 207 234 220", "M278 220 Q308 207 336 222", 12),
  straight: () => browPair("M176 218 H234", "M278 218 H336", 8),
  thin: () => browPair("M176 222 Q206 210 234 218", "M278 218 Q306 210 336 222", 5),
  angry: () => browPair("M180 212 L234 226", "M332 212 L278 226", 9),
  worried: () => browPair("M180 226 L234 212", "M332 226 L278 212", 8),
  short: () => browPair("M190 218 H228", "M284 218 H322", 9),
  lifted: () => browPair("M176 222 Q204 208 234 220", "M280 214 Q308 200 336 214", 8),
  tapered: () => browPair("M176 222 Q210 204 238 216", "M274 216 Q302 204 336 222", 7),
};

// ---------------------------------------------------------------- eyewear (lens y 239-309), arms separate
const lens = (cx: number, r: number) => `<circle cx="${cx}" cy="${EYE.cy}" r="${r}"/>`;
const arms = `<path d="M175 262 L136 250 M337 262 L376 250" ${stroke(6)}/>`;
export const SOLID_LENS = new Set(["sunglasses", "shades", "visor", "roundShades", "heartSolid", "aviator", "wayfarer", "goggles", "catSolid", "eyeMask", "vShades", "slits"]);
const HEART = "M0 18 C-34 -6 -22 -30 0 -14 C22 -30 34 -6 0 18Z";
export const EYEWEAR: Record<string, () => string> = {
  none: () => "",
  round: () => `<g ${stroke(7)}>${lens(206, 33)}${lens(306, 33)}<path d="M239 256 Q256 246 273 256"/></g>`,
  square: () => `<g ${stroke(7)}><rect x="172" y="242" width="68" height="60" rx="14"/><rect x="272" y="242" width="68" height="60" rx="14"/><path d="M240 252 H272"/></g>`,
  cat: () => `<g ${stroke(7)}><path d="M172 256 Q176 244 200 244 H236 Q242 280 226 298 H200 Q176 296 172 256Z"/><path d="M340 256 Q336 244 312 244 H276 Q270 280 286 298 H312 Q336 296 340 256Z"/><path d="M240 252 Q256 244 272 252"/></g>`,
  sunglasses: () => `<g fill="${INK}"><path d="M172 244 H240 L234 292 Q206 310 178 292Z"/><path d="M340 244 H272 L278 292 Q306 310 334 292Z"/><rect x="238" y="246" width="36" height="9"/></g>`,
  shades: () => `<g fill="${INK}"><rect x="170" y="246" width="72" height="44" rx="10"/><rect x="270" y="246" width="72" height="44" rx="10"/><rect x="240" y="248" width="32" height="8"/></g>`,
  heart: () => `<g ${stroke(7)}><path d="${HEART}" transform="translate(206 270)"/><path d="${HEART}" transform="translate(306 270)"/><path d="M232 258 Q256 248 280 258"/></g>`,
  heartSolid: () => `<g fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="${HEART}" transform="translate(206 270)"/><path d="${HEART}" transform="translate(306 270)"/><path d="M232 258 Q256 248 280 258" fill="none"/></g>`,
  roundShades: () => `<g fill="${INK}"><circle cx="206" cy="272" r="33"/><circle cx="306" cy="272" r="33"/><rect x="236" y="256" width="40" height="8"/></g>`,
  wire: () => `<g ${stroke(4.5)}>${lens(206, 33)}${lens(306, 33)}<path d="M239 256 Q256 246 273 256"/></g>`,
  aviator: () => `<g fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M172 248 H240 Q244 290 214 306 Q176 300 172 248Z"/><path d="M340 248 H272 Q268 290 298 306 Q336 300 340 248Z"/><path d="M240 254 H272" fill="none" stroke-width="7"/></g>`,
  squareThin: () => `<g ${stroke(5)}><rect x="172" y="248" width="68" height="48" rx="5"/><rect x="272" y="248" width="68" height="48" rx="5"/><path d="M240 258 H272"/></g>`,
  squareBold: () => `<g ${stroke(6)}><rect x="172" y="240" width="66" height="58" rx="10"/><rect x="274" y="240" width="66" height="58" rx="10"/><path d="M238 254 H274"/></g>`,
  roundThick: () => `<g ${stroke(7)}>${lens(206, 33)}${lens(306, 33)}<path d="M239 256 Q256 246 273 256"/></g>`,
  monocle: () => `<g ${stroke(6)}>${lens(306, 33)}</g>`,
  wayfarer: () => `<g fill="${INK}"><path d="M170 246 H242 L238 292 Q206 300 176 292Z"/><path d="M342 246 H270 L274 292 Q306 300 336 292Z"/><rect x="238" y="250" width="36" height="8"/></g><g fill="#fff"><path d="M182 256 H198 L190 268Z"/><path d="M282 256 H298 L290 268Z"/></g>`,
  goggles: () => `<g fill="url(#ht)" stroke="${INK}" stroke-width="8"><circle cx="206" cy="272" r="28"/><circle cx="306" cy="272" r="28"/></g><path d="M234 256 H278" ${stroke(6)}/>`,
  catSolid: () => `<g fill="${INK}"><path d="M170 256 Q174 244 200 244 H238 Q244 282 228 300 H200 Q176 298 170 256Z"/><path d="M342 256 Q338 244 312 244 H274 Q268 282 284 300 H312 Q336 298 342 256Z"/><rect x="236" y="250" width="40" height="8"/></g>`,
  eyeMask: () => `<g><path d="M168 250 Q200 240 238 250 H274 Q312 240 344 250 L340 292 Q310 298 276 290 V262 H236 V290 Q202 298 172 292Z" fill="${INK}"/><ellipse cx="206" cy="272" rx="20" ry="15" fill="#fff"/><ellipse cx="306" cy="272" rx="20" ry="15" fill="#fff"/><circle cx="206" cy="274" r="7" fill="${INK}"/><circle cx="306" cy="274" r="7" fill="${INK}"/></g>`,
  vShades: () => `<g fill="${INK}"><path d="M172 246 H240 L220 298Z"/><path d="M340 246 H272 L292 298Z"/><rect x="238" y="250" width="36" height="8"/></g>`,
  slits: () => `<g><path d="M168 250 H344 V282 H276 V262 H236 V282 H168Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><rect x="186" y="262" width="40" height="6" rx="3" fill="#fff"/><rect x="286" y="262" width="40" height="6" rx="3" fill="#fff"/></g>`,
  visor: () => `<g fill="${INK}"><path d="M168 244 Q256 232 344 244 L340 266 Q256 258 172 266Z"/></g>`,
};

// Christmas parts are the one place the art uses fixed colour: red, white and green read as Christmas only in those colours.
const XMAS_RED = "#e5303a";
const XMAS_GREEN = "#1f9d55";
// Six arms with a small chevron on each, about 18 units across.
export const SNOWFLAKE = [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M0 0 V-18 M-5 -15 L0 -10 L5 -15"/>`).join("");
// ---------------------------------------------------------------- nose (zone y 316-356, x 240-286), local origin (262,336)
// Shapes are drawn small in local units and scaled up so every nose reads as large as the tall one.
const NOSE_K = 1.5;
const noseStroke = (d: string, k = NOSE_K) =>
  `<g transform="translate(${k === 1 ? 262 : 258} ${k === 1 ? 336 : 334}) scale(${k})"><path d="${d}" ${stroke(6.5 / k)}/></g>`;
const noseDots = (pts: number[][], r: number) => at(258, 334, `<g transform="scale(${NOSE_K})">` + pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`).join("") + "</g>");
export const NOSES: Record<string, () => string> = {
  none: () => "",
  tall: () => noseStroke("M-8 -62 L-14 12 H8", 1),
  long: () => noseStroke("M8 -18 L-8 14 H10"),
  seven: () => noseStroke("M-6 -16 H8 L-6 16 H10"),
  diagonal: () => noseStroke("M10 -14 L-8 14 H8"),
  bracketL: () => noseStroke("M6 -18 C-8 -8 -8 6 4 16"),
  bracketR: () => noseStroke("M-4 -18 C10 -8 10 6 -2 16"),
  corner: () => noseStroke("M0 -14 V10 H14"),
  tick: () => noseStroke("M0 -8 Q-4 4 4 12"),
  curl: () => noseStroke("M4 -16 C-10 -4 -6 10 6 8"),
  wave: () => noseStroke("M-4 -16 C8 -8 -8 4 2 16"),
  dot: () => noseDots([[0, 6]], 4.5),
  button: () => noseDots([[0, 4]], 8),
  nostrils: () => noseDots([[-8, 8], [8, 8]], 3.5),
  caret: () => noseStroke("M-9 8 L0 -8 L9 8"),
  cup: () => noseStroke("M-10 0 Q0 16 10 0"),
  line: () => noseStroke("M0 -18 V14"),
  lineFoot: () => noseStroke("M4 -18 V10 Q0 16 -8 14"),
  hook: () => noseStroke("M-2 -16 V8 Q2 16 10 12"),
  triangle: () => noseStroke("M0 -14 L-11 12 H11Z"),
  arcs: () => noseStroke("M-12 6 Q-12 16 0 12 Q12 16 12 6"),
  sprout: () => noseStroke("M0 14 V-6 Q-2 -14 6 -16"),
  swoosh: () => noseStroke("M-6 -14 Q10 -2 -2 6 Q-6 10 4 14"),
  step: () => noseStroke("M-4 -18 V12 H16"),
  angle: () => noseStroke("M10 -16 L-6 8 L4 13"),
  comma: () => noseStroke("M2 -4 Q8 4 -2 12"),
  rudolph: () => at(258, 334, `<g transform="scale(${NOSE_K})"><circle cx="0" cy="4" r="11" fill="${XMAS_RED}" stroke="${INK}" stroke-width="4"/><circle cx="-4" cy="0" r="3" fill="#fff"/></g>`),
};

// ---------------------------------------------------------------- mouth + facial hair (local origin (250,388))
const M = (inner: string) => at(250, 388, inner);
const ms = (d: string, w = 6.5) => M(`<path d="${d}" ${stroke(w)}/>`);
const inkShape = (d: string) => M(`<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
const hairShape = (d: string, w = 5) => `<path d="${d}" fill="url(#ht)" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const smallMouth = `<path d="M-16 14 Q1 24 18 14" ${stroke(6)}/>`;
const stubble = () => {
  let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  let g = "";
  for (let i = 0; i < 400 && g.length < 4200; i++) {
    const x = 140 + rnd() * 232, y = 372 + rnd() * 76;
    const inFace = ((x - 256) / 120) ** 2 + ((y - 312) / 138) ** 2 < 0.9;
    const nearMouth = Math.abs(x - 250) < 40 && y < 410;
    if (inFace && !nearMouth) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${INK}"/>`;
  }
  return g;
};

export const MOUTH_BIG = new Set(["beard", "beardLong", "goatee", "stubble", "soulPatch", "chinstrap", "beardPointed", "beardSolid", "chinStrip", "dotsBeard", "hatchBeard", "mask", "santaBeard"]);

export const MOUTHS: Record<string, () => string> = {
  none: () => "",
  slant: () => ms("M-12 4 L37 -7", 6.5),
  tiny: () => ms("M-16 -2 Q1 10 20 0", 7),
  smile: () => ms("M-22 -2 Q0 14 22 -2"),
  grin: () => ms("M-12 0 Q0 8 12 0"),
  flat: () => ms("M-18 0 H18"),
  smirk: () => ms("M-16 4 Q0 6 16 -6"),
  smirkR: () => ms("M-16 -6 Q0 6 16 4"),
  frown: () => ms("M-18 6 Q0 -8 18 6"),
  wavy: () => ms("M-22 0 Q-11 -9 0 0 T22 0", 6),
  cat: () => ms("M-20 -2 Q-10 10 0 0 Q10 10 20 -2", 6),
  dash: () => ms("M-8 0 H8", 10),
  dot: () => M(`<circle r="5" fill="${INK}"/>`),
  o: () => M(`<ellipse rx="9" ry="12" fill="${INK}"/>`),
  open: () => M(`<ellipse rx="12" ry="14" fill="${INK}"/>`),
  openSmile: () => inkShape("M-22 -6 H22 Q20 16 0 16 Q-20 16 -22 -6Z"),
  laugh: () => inkShape("M-24 -8 H24 Q22 20 0 20 Q-22 20 -24 -8Z") + M(`<rect x="-18" y="-6" width="36" height="8" rx="3" fill="#fff"/>`),
  fang: () => inkShape("M-14 -4 Q0 -10 14 -4 Q8 14 0 14 Q-8 14 -14 -4Z") + M(`<path d="M-7 -3 L-3 8 L1 -3Z" fill="#fff"/>`),
  bean: () => inkShape("M-16 0 Q-14 -8 -2 -6 Q10 -10 16 -2 Q14 10 0 10 Q-12 10 -16 0Z"),
  uSmall: () => ms("M-8 -6 V2 Q0 12 8 2 V-6", 6),
  curlTongue: () => ms("M-22 4 Q0 12 14 4 Q22 -2 14 -8 Q6 -10 6 -2", 6),
  oval: () => M(`<ellipse rx="11" ry="18" fill="${INK}"/>`),
  chinstrap: () => `<path d="M138 330 C140 420 190 456 256 458 C322 456 372 420 374 330" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>${at(250, 392, smallMouth)}`,
  smileWide: () => ms("M-30 -4 Q0 22 30 -4", 6),
  uBold: () => ms("M-14 -6 Q0 20 14 -6", 10),
  snake: () => ms("M-26 2 Q-17 -8 -8 2 T10 2 T28 2", 6),
  zigzag: () => ms("M-24 2 L-12 -6 L0 2 L12 -6 L24 2", 6),
  buck: () => M(`<path d="M-18 -4 Q0 4 18 -4" ${stroke(6)}/><rect x="-8" y="-1" width="16" height="15" rx="3" fill="#fff" stroke="${INK}" stroke-width="5"/>`),
  shush: () => ms("M0 -8 V10", 7),
  dMouth: () => inkShape("M-20 -2 Q-2 -14 20 -2 Q10 16 -8 12 Q-20 8 -20 -2Z"),
  pipe: () => M(`<path d="M-6 0 Q-6 14 8 14 H14 Q18 0 8 0Z" fill="${INK}"/><path d="M14 8 Q34 8 38 -8" ${stroke(6)}/>`),
  cigarette: () => M(`<g transform="rotate(-12)"><rect x="-4" y="-4" width="48" height="9" rx="2" fill="#fff" stroke="${INK}" stroke-width="5"/><rect x="-4" y="-4" width="12" height="9" fill="${INK}"/></g>`),
  donut: () => M(`<circle r="17" fill="#fff" stroke="${INK}" stroke-width="5"/><circle r="6" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-11 -9 l3 3 M9 -11 l3 3 M10 9 l3 -3 M-10 9 l3 -3" ${stroke(3)}/>`),
  curlStache: () => `${at(250, 388, hairShape("M-34 4 Q-30 -10 -12 -8 Q0 -6 0 -2 Q0 -6 12 -8 Q30 -10 34 4 Q30 0 22 0 Q8 2 0 4 Q-8 2 -22 0 Q-30 0 -34 4Z"))}${M(smallMouth)}`,
  walrus: () => `${inkShape("M-44 -6 Q-22 -22 0 -6 Q22 -22 44 -6 Q40 12 22 12 Q0 4 -22 12 Q-40 12 -44 -6Z")}${M(`<path d="M-8 14 H8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`)}`,
  beardPointed: () =>
    `<path d="M128 296 C134 400 206 440 256 492 C306 440 378 400 384 296 C354 352 314 392 256 392 C198 392 156 352 128 296Z" fill="url(#ht)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="248" cy="404" rx="30" ry="18" fill="#fff"/>${at(250, 392, smallMouth)}`,
  beardSolid: () =>
    `<path d="M130 292 C124 440 190 470 256 470 C322 470 388 440 382 292 C354 352 314 392 256 392 C198 392 158 352 130 292Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="248" cy="404" rx="30" ry="16" fill="#fff"/>${at(250, 392, smallMouth)}`,
  chinStrip: () => `<path d="M236 408 Q256 420 276 408 L270 444 Q256 450 242 444Z" fill="${INK}"/>${at(250, 388, smallMouth)}`,
  dotsBeard: () =>
    `<g fill="${INK}">${Array.from({ length: 13 }, (_, i) => {
      const a = (Math.PI * (0.12 + 0.76 * (i / 12)));
      return `<circle cx="${(256 + Math.cos(a) * 118).toFixed(0)}" cy="${(318 + Math.sin(a) * 126).toFixed(0)}" r="${i % 2 ? 4.5 : 6}"/>`;
    }).join("")}</g>${at(250, 388, smallMouth)}`,
  hatchBeard: () =>
    `<g ${stroke(4)}>${Array.from({ length: 15 }, (_, i) => {
      const a = (Math.PI * (0.1 + 0.8 * (i / 14)));
      const x = 256 + Math.cos(a) * 118, y = 318 + Math.sin(a) * 126;
      return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(-Math.cos(a) * 14).toFixed(0)} ${(-Math.sin(a) * 14).toFixed(0)}"/>`;
    }).join("")}</g>${at(250, 388, smallMouth)}`,
  mask: () => `<path d="M172 370 H340 L330 424 Q256 442 182 424Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M190 392 H322 M188 408 H324" fill="none" stroke="${INK}" stroke-width="3"/><path d="M172 374 L142 350 M340 374 L370 350" ${stroke(5)}/>`,
  toothy: () => M(`<path d="M-24 0 Q0 -14 24 0 Q20 16 0 17 Q-20 16 -24 0Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><g fill="${INK}"><circle cx="-9" cy="5" r="2.6"/><circle cx="0" cy="7" r="2.6"/><circle cx="9" cy="5" r="2.6"/></g>`),
  lips: () => inkShape("M-20 0 Q-9 -10 0 -4 Q9 -10 20 0 Q9 12 -20 0Z"),
  pout: () => inkShape("M0 9 Q-14 1 -10 -8 Q-4 -10 0 -4 Q4 -10 10 -8 Q14 1 0 9Z"),
  tongue: () => ms("M-22 -4 Q0 14 22 -4") + M(`<path d="M-4 8 Q4 24 14 10" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`),
  teeth: () => M(`<rect x="-20" y="-9" width="40" height="18" rx="7" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M-7 -9 V9 M7 -9 V9" ${stroke(4)}/>`),
  grimace: () => M(`<rect x="-22" y="-8" width="44" height="16" rx="5" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M-22 0 H22 M-8 -8 V8 M8 -8 V8" ${stroke(4)}/>`),
  whistle: () => M(`<circle r="8" fill="#fff" stroke="${INK}" stroke-width="6"/>`),
  kiss: () => M(`<path d="M-14 0 Q0 -12 14 0 Q0 12 -14 0Z" fill="${INK}"/>`),
  halfline: () => ms("M-14 -2 H14 M-8 8 H8", 6),
  moustache: () => `<g>${at(250, 388, hairShape("M-36 0 Q-18 -18 0 -6 Q18 -18 36 0 Q20 12 0 4 Q-20 12 -36 0Z"))}${M(smallMouth)}</g>`,
  handlebar: () => `<g>${at(250, 388, hairShape("M-44 -10 Q-40 2 -26 2 Q-10 -12 0 -4 Q10 -12 26 2 Q40 2 44 -10 Q36 10 22 10 Q8 4 0 8 Q-8 4 -22 10 Q-36 10 -44 -10Z"))}${M(smallMouth)}</g>`,
  soulPatch: () => `${M(`<path d="M-16 -2 Q1 10 20 0" ${stroke(7)}/>`)}${at(250, 388, hairShape("M-9 16 Q0 12 9 16 Q8 28 0 30 Q-8 28 -9 16Z"))}`,
  goatee: () => `${at(250, 388, hairShape("M-34 -2 Q-18 -14 0 -4 Q18 -14 34 -2 Q30 40 0 46 Q-30 40 -34 -2Z", 5))}${M(`<ellipse cy="10" rx="16" ry="8" fill="#fff"/>${smallMouth}`)}`,
  stubble: () => `<g>${stubble()}</g>${M(`<path d="M-16 -2 Q1 10 20 0" ${stroke(7)}/>`)}`,
  beard: () =>
    `<path d="M128 292 C134 406 192 462 256 462 C322 462 378 406 384 292 C354 352 314 392 256 392 C198 392 156 352 128 292Z" fill="url(#ht)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="248" cy="404" rx="34" ry="20" fill="#fff"/>${at(250, 392, smallMouth)}`,
  beardLong: () =>
    `<path d="M126 292 C124 420 176 490 256 498 C336 490 388 420 386 292 C354 352 314 392 256 392 C198 392 158 352 126 292Z" fill="url(#ht)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M200 420 V470 M256 424 V488 M312 420 V470" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><ellipse cx="248" cy="404" rx="34" ry="20" fill="#fff"/>${at(250, 392, smallMouth)}`,
  santaBeard: () =>
    `<path d="M128 292 C130 384 150 428 184 452 C196 478 224 482 238 468 C252 488 282 486 292 468 C312 484 338 474 340 452 C378 430 394 384 386 292 C354 352 314 392 256 392 C198 392 158 352 126 292Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M168 440 C172 428 182 424 190 428 M330 440 C334 428 344 424 352 428" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${at(250, 388, `<path d="M-52 4 Q-40 -20 -12 -8 Q0 -4 0 -2 Q0 -4 12 -8 Q40 -20 52 4 Q44 20 22 14 Q6 10 0 14 Q-6 10 -22 14 Q-44 20 -52 4Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-14 24 Q2 34 18 24" ${stroke(5.5)}/>`)}`,
};

// ---------------------------------------------------------------- accessories
export const ACCESSORIES: Record<string, (covered: boolean) => string> = {
  none: () => "",
  earring: (c) => (c ? "" : `<circle cx="418" cy="380" r="9" ${stroke(5.5)}/>`),
  freckles: () => `<g fill="${INK}"><circle cx="182" cy="322" r="3.4"/><circle cx="200" cy="332" r="3.4"/><circle cx="314" cy="332" r="3.4"/><circle cx="332" cy="322" r="3.4"/></g>`,
  both: (c) => ACCESSORIES.freckles(c) + ACCESSORIES.earring(c),
  blush: () => `<g stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M176 326 l8 -8 M188 330 l8 -8 M200 334 l8 -8 M304 334 l8 -8 M316 330 l8 -8 M328 326 l8 -8"/></g>`,
  spots: () => `<g fill="${INK}"><circle cx="160" cy="350" r="6"/><circle cx="182" cy="372" r="8"/><circle cx="168" cy="396" r="5"/><circle cx="350" cy="352" r="6"/><circle cx="330" cy="374" r="8"/><circle cx="344" cy="398" r="5"/></g>`,
  pencil: () => `<g transform="rotate(-32 404 226)"><rect x="370" y="218" width="64" height="16" fill="url(#ht)" stroke="${INK}" stroke-width="5"/><path d="M370 218 L346 226 L370 234Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M356 222 L346 226 L356 230Z" fill="${INK}"/></g>`,
  flower: () => `<g transform="translate(404 150)" fill="#fff" stroke="${INK}" stroke-width="5">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(Math.cos((a * Math.PI) / 180) * 15).toFixed(1)}" cy="${(Math.sin((a * Math.PI) / 180) * 15).toFixed(1)}" r="12"/>`).join("")}<circle r="7" fill="${INK}"/></g>`,
  feather: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M398 126 C436 170 430 226 402 246 C384 210 384 166 398 126Z" fill="#fff"/><path d="M398 126 L402 246" fill="none"/><path d="M402 236 C416 226 424 214 428 196 C414 208 408 222 402 236Z" fill="url(#ht)"/></g>`,
  candle: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="244" y="76" width="24" height="40" fill="#fff"/><path d="M250 76 V98 M262 76 V98" fill="none"/><path d="M256 46 Q272 62 256 74 Q240 62 256 46Z" fill="${INK}"/></g>`,
  partyHat: () => `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><clipPath id="kohHat"><path d="M214 124 L256 22 L298 124Z"/></clipPath><path d="M214 124 L256 22 L298 124Z" fill="#fff"/><g clip-path="url(#kohHat)" fill="${INK}" stroke="none"><path d="M200 50 L320 78 V94 L200 66Z"/><path d="M200 92 L320 120 V136 L200 108Z"/></g><circle cx="256" cy="20" r="10" fill="#fff"/></g>`,
  gradCap: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M206 100 V132 Q256 152 306 132 V100Z" fill="${INK}"/><path d="M150 84 L256 44 L362 84 L256 120Z" fill="${INK}"/><path d="M340 90 V136" fill="none"/><path d="M332 136 H348 L350 152 H330Z" fill="${INK}"/></g>`,
  bunnyEars: () => `<g fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><ellipse cx="206" cy="60" rx="24" ry="56" transform="rotate(-14 206 60)"/><ellipse cx="306" cy="60" rx="24" ry="56" transform="rotate(14 306 60)"/></g><path d="M208 36 Q204 66 210 92 M304 36 Q308 66 302 92" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  catEars: () => `<g fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M148 132 L162 64 L216 112Z"/><path d="M364 132 L350 64 L296 112Z"/></g><path d="M166 98 L168 82 M346 98 L344 82" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  sprouts: () => `<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"><path d="M200 118 V74 M200 98 L180 76 M200 92 L220 70"/><path d="M312 118 V74 M312 98 L292 76 M312 92 L332 70"/></g>`,
  bow: () => `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M256 100 C226 66 186 70 186 98 C186 128 226 126 256 100 C286 126 326 128 326 98 C326 70 286 66 256 100Z" fill="#fff"/><circle cx="256" cy="100" r="9" fill="${INK}"/></g>`,
  horns: () => `<g fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M152 134 Q146 80 190 62 Q178 96 206 118Z"/><path d="M360 134 Q366 80 322 62 Q334 96 306 118Z"/></g>`,
  code404: () => `<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M200 36 L186 74 H216 M208 52 V90"/><ellipse cx="256" cy="64" rx="15" ry="28"/><path d="M312 36 L298 74 H328 M320 52 V90"/></g>`,
  sweat: () => `<path d="M404 138 Q422 166 404 184 Q386 166 404 138Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  earbud: () => `<g fill="#fff" stroke="${INK}" stroke-width="5" stroke-linecap="round"><circle cx="102" cy="376" r="13"/></g><path d="M114 370 H122 M114 382 H122" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  confetti: () => `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M56 78 L62 92 L76 98 L62 104 L56 118 L50 104 L36 98 L50 92Z"/><path d="M428 70 L433 82 L445 87 L433 92 L428 104 L423 92 L411 87 L423 82Z"/><path d="M386 54 q10 -14 20 0 t20 0"/><path d="M44 190 q14 -10 22 6 M60 170 l14 -6"/><path d="M450 170 l16 -10 M454 200 l18 -4"/><path d="M88 392 l10 14"/></g>`,
  arrows: () => `<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M30 208 H104 M44 208 L58 198 M44 208 L58 218"/><path d="M408 196 H480 M480 196 L466 186 M480 196 L466 206 M420 196 L412 186 M432 196 L424 186"/></g>`,
  halo: () => `<ellipse cx="256" cy="62" rx="58" ry="14" ${stroke(6)}/>`,
  crown: () => `<path d="M196 104 L204 50 L232 80 L256 42 L280 80 L308 50 L316 104Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
  antenna: () => `<path d="M256 112 V54" ${stroke(6)}/><circle cx="256" cy="42" r="11" fill="${INK}"/>`,
  hearts: () => `<g fill="${INK}"><path d="${HEART}" transform="translate(62 104) scale(.7)"/><path d="${HEART}" transform="translate(448 130) scale(.55)"/><path d="${HEART}" transform="translate(430 60) scale(.4)"/></g>`,
  anger: () => `<path d="M388 112 q12 8 4 18 M424 112 q-12 8 -4 18 M388 150 q12 -8 4 -18 M424 150 q-12 -8 -4 -18" ${stroke(5)}/>`,
  zzz: () => `<g ${stroke(6)}><path d="M410 96 h28 l-28 32 h28"/><path d="M448 50 h18 l-18 22 h18"/></g>`,
  question: () => `<g ${stroke(7)}><path d="M410 78 q0 -26 26 -26 q26 0 26 24 q0 16 -22 24 v8"/></g><circle cx="440" cy="132" r="5" fill="${INK}"/>`,
  lightning: () => `<path d="M440 40 L410 98 H434 L418 152 L464 86 H438Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  notes: () => `<g ${stroke(6)}><path d="M72 128 V70 L104 62 V120"/></g><g fill="${INK}"><ellipse cx="62" cy="130" rx="12" ry="9"/><ellipse cx="94" cy="122" rx="12" ry="9"/></g>`,
  butterfly: () => `<g fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><ellipse cx="58" cy="88" rx="20" ry="26" transform="rotate(-24 58 88)"/><ellipse cx="96" cy="88" rx="20" ry="26" transform="rotate(24 96 88)"/></g><path d="M77 74 V112" ${stroke(5)}/>`,
  stars: () => `<g fill="${INK}"><path id="kohStar" d="M0 -16 L5 -5 L16 0 L5 5 L0 16 L-5 5 L-16 0 L-5 -5Z" transform="translate(66 82)"/><path d="M0 -16 L5 -5 L16 0 L5 5 L0 16 L-5 5 L-16 0 L-5 -5Z" transform="translate(446 70) scale(.7)"/><path d="M0 -16 L5 -5 L16 0 L5 5 L0 16 L-5 5 L-16 0 L-5 -5Z" transform="translate(440 430) scale(.8)"/></g>`,
  mole: () => `<circle cx="318" cy="342" r="5" fill="${INK}"/>`,
  plaster: () => `<g transform="rotate(-28 320 330)"><rect x="296" y="320" width="48" height="20" rx="8" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M314 322 V338 M326 322 V338" ${stroke(3)}/></g>`,
  scar: () => `<path d="M184 318 l22 18 M190 332 l8 -8 M200 340 l8 -8" ${stroke(4.5)}/>`,
  santaHat: () => `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M168 116 C166 60 224 28 280 38 C334 48 372 88 390 152 C370 132 352 122 344 116Z" fill="${XMAS_RED}"/><rect x="154" y="102" width="204" height="38" rx="19" fill="#fff"/><circle cx="392" cy="158" r="21" fill="#fff"/></g>`,
  elfHat: () => `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M170 116 C196 76 240 40 296 10 C300 52 330 88 352 116Z" fill="${XMAS_GREEN}"/><rect x="158" y="102" width="196" height="32" rx="16" fill="${XMAS_RED}"/><circle cx="296" cy="12" r="11" fill="#f2b632"/></g>`,
  antlers: () => {
    const one = `<path d="M196 128 C186 92 176 62 150 36 M182 84 C168 72 150 70 136 76 M168 54 C162 40 166 28 176 22"/>`;
    const both = `${one}<g transform="translate(512 0) scale(-1 1)">${one}</g>`;
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${INK}" stroke-width="20">${both}</g><g stroke="#a8693a" stroke-width="8">${both}</g></g>`;
  },
  snowflakes: () => {
    const flake = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${INK}" stroke-width="${(4 / k).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round">${SNOWFLAKE}</g>`;
    return flake(66, 86, 1.5) + flake(446, 70, 1.2) + flake(430, 150, 0.9) + flake(92, 160, 0.9);
  },
  holly: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M404 156 C380 134 386 108 410 104 C412 128 426 140 404 156Z" fill="${XMAS_GREEN}"/><path d="M404 156 C432 148 448 126 436 106 C416 112 400 130 404 156Z" fill="${XMAS_GREEN}"/><circle cx="394" cy="162" r="9" fill="${XMAS_RED}"/><circle cx="414" cy="166" r="9" fill="${XMAS_RED}"/><circle cx="404" cy="148" r="9" fill="${XMAS_RED}"/></g>`,
};

// ---------------------------------------------------------------- hair
const FILLS: Record<string, string> = { black: INK, grey: "#8d8c96", white: "#fff" };
// Natural and playful hair colours offered next to the picker. A hex value is the colour itself.
const HAIR_COLOURS = ["#5a3a22", "#9b3d23", "#e4c27a", "#d1672b", "#ff7aa8", "#59a5ff", "#8a5cf0", "#12c95c"];
const fillOf = (f: string) => FILLS[f] ?? (isHex(f) ? f : INK);
type HairCtx = { A: string; D: string; f: string };
const detail = (c: HairCtx, d: string, w = 5) =>
  `<path d="${d}" fill="none" stroke="${c.D}" stroke-width="${w}" stroke-linecap="round" ${c.D === "#fff" ? 'opacity=".6"' : ""}/>`;
const shape = (c: HairCtx, d: string) => `<path d="${d}" ${c.A}/>`;
// A dome over the head: peak y, centre hairline y.
const cap = (peak: number, hl: number, x0 = 132, x1 = 380) => {
  const t = 212 - (212 - peak) / 0.75;
  return `M${x0} 208 C${x0} ${t} ${x1} ${t} ${x1} 208 Q256 ${hl} ${x0} 208Z`;
};
const circ = (c: HairCtx, list: number[][]) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${c.A}/>`).join("");
const tail = (c: HairCtx, x: number, y0: number, n: number) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="${x + (i % 2 ? 8 : -8)}" cy="${y0 + i * 44}" rx="24" ry="28" ${c.A}/>`).join("");

type HairDef = { tag: HairTag; ears?: boolean; back?: (c: HairCtx) => string; front?: (c: HairCtx) => string };
export const HAIR: Record<string, HairDef> = {
  none: { tag: "short" },
  buzz: { tag: "short", front: (c) => shape(c, cap(106, 176)) },
  crop: { tag: "short", front: (c) => shape(c, cap(98, 160)) + detail(c, "M186 140 L206 118 M300 128 L326 114 M240 126 L252 108") },
  spiky: {
    tag: "short",
    front: (c) =>
      shape(c, cap(110, 164)) +
      shape(c, "M118 228 L112 158 L150 196 L166 112 L210 164 L238 96 L270 156 L308 102 L328 168 L376 124 L388 176 L400 148 L396 214 L356 194 Q256 154 172 194Z") +
      detail(c, "M176 168 L206 128 M300 140 L330 112 M232 150 L252 116"),
  },
  quiff: {
    tag: "short",
    front: (c) =>
      shape(c, "M134 208 C118 118 196 66 292 80 C372 92 396 150 380 208 Q340 178 300 172 C262 166 196 170 134 208Z") + detail(c, "M190 120 Q250 84 320 104 M170 156 Q230 110 300 126"),
  },
  sidePart: {
    tag: "short",
    front: (c) => shape(c, cap(98, 164)) + detail(c, "M196 118 Q214 148 216 178 M178 168 Q200 138 214 126"),
  },
  bowl: {
    tag: "short",
    front: (c) => shape(c, "M128 190 C124 88 388 88 384 190 Q358 198 332 190 Q304 198 276 190 Q248 198 220 190 Q192 198 164 190 Q146 196 128 190Z") + detail(c, "M170 130 Q256 100 342 130"),
  },
  pixie: {
    tag: "short",
    front: (c) =>
      shape(c, "M126 206 C120 100 300 68 372 128 C398 158 390 190 384 204 Q330 150 250 176 Q190 196 126 206Z") + detail(c, "M190 128 Q250 100 320 112"),
  },
  curlyShort: {
    tag: "short",
    front: (c) => circ(c, [[150, 176, 34], [176, 136, 42], [224, 112, 46], [288, 112, 46], [336, 136, 42], [364, 176, 34], [204, 150, 38], [308, 150, 38], [256, 134, 40]]),
  },
  wavyShort: {
    tag: "short",
    front: (c) =>
      shape(c, "M134 204 C126 100 200 74 256 74 C330 74 388 112 380 204 Q348 174 316 196 Q286 168 254 192 Q220 168 190 196 Q160 174 134 204Z") + detail(c, "M176 136 Q216 108 258 132 M286 112 Q326 126 344 160"),
  },
  flatTop: {
    tag: "short",
    front: (c) => shape(c, "M140 204 L146 98 H366 L372 204 Q256 168 140 204Z") + detail(c, "M170 120 H342"),
  },
  mohawk: {
    tag: "short",
    front: (c) => shape(c, "M222 196 L230 86 Q256 46 282 86 L290 196 Q256 178 222 196Z") + detail(c, "M246 90 V170 M266 90 V170"),
  },
  topknot: {
    tag: "short",
    front: (c) => `<circle cx="256" cy="66" r="46" ${c.A}/>` + shape(c, cap(104, 166)) + detail(c, "M232 62 a28 22 0 1 1 34 20"),
  },
  spaceBuns: {
    tag: "short",
    front: (c) => `<circle cx="168" cy="92" r="36" ${c.A}/><circle cx="344" cy="92" r="36" ${c.A}/>` + shape(c, cap(104, 166)),
  },
  afro: {
    tag: "short",
    back: (c) => circ(c, [[132, 224, 52], [118, 158, 54], [156, 100, 56], [230, 70, 58], [302, 70, 58], [356, 100, 56], [394, 158, 54], [380, 224, 52], [256, 96, 66]]),
    front: (c) => shape(c, cap(100, 174)),
  },
  cloud: {
    tag: "long",
    back: (c) => shape(c, "M74 300 C38 200 78 84 170 70 C222 42 300 42 352 70 C444 84 474 200 438 300 C428 344 398 356 384 326 L130 326 C114 356 84 344 74 300Z"),
    front: (c) => shape(c, "M140 198 C150 130 260 112 352 148 C344 180 300 164 256 156 C204 148 170 172 140 198Z"),
  },
  beret: {
    tag: "covered",
    front: (c) =>
      shape(c, "M150 190 C150 120 362 120 362 190 Q256 172 150 190Z") +
      `<path d="M140 150 C132 62 380 62 372 150 Q256 126 140 150Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M262 76 Q268 52 284 44" ${stroke(8)}/>`,
  },
  cowboy: {
    tag: "covered",
    front: (c) =>
      shape(c, "M190 160 C186 90 226 66 256 84 C286 66 326 90 322 160Z") +
      shape(c, "M70 150 C110 188 190 190 256 182 C322 190 402 188 442 150 C410 140 380 150 322 154 L190 154 C132 150 102 140 70 150Z"),
  },
  fez: {
    tag: "covered",
    front: (c) => shape(c, "M170 160 L186 82 H326 L342 160 Q256 178 170 160Z") + `<path d="M326 96 Q372 94 376 140" ${stroke(5)}/><ellipse cx="376" cy="148" rx="7" ry="12" fill="${INK}"/>`,
  },
  bucket: {
    tag: "covered",
    front: (c) => shape(c, "M178 170 L196 84 H316 L334 170Z") + shape(c, "M124 176 C170 190 342 190 388 176 L372 160 H140Z"),
  },
  headphones: {
    tag: "short",
    ears: true,
    front: (c) =>
      `<path d="M112 236 C100 60 412 60 400 236" ${stroke(8)}/><ellipse cx="108" cy="250" rx="20" ry="28" ${c.A}/><ellipse cx="404" cy="250" rx="20" ry="28" ${c.A}/>`,
  },
  dreads: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M98 430 C84 190 140 80 256 80 C372 80 428 190 414 430 q-10 26 -22 0 q-12 26 -24 0 q-12 26 -24 0 H168 q-12 26 -24 0 q-12 26 -24 0 q-12 26 -22 0Z"),
    front: (c) => shape(c, cap(100, 170)) + detail(c, "M150 150 V200 M190 120 V190 M322 120 V190 M362 150 V200"),
  },
  curlyBob: {
    tag: "long",
    ears: true,
    back: (c) => circ(c, [[112, 300, 40], [100, 236, 44], [130, 170, 46], [188, 120, 50], [256, 104, 56], [324, 120, 50], [382, 170, 46], [412, 236, 44], [400, 300, 40], [118, 360, 34], [394, 360, 34]]),
    front: (c) => shape(c, cap(100, 170)),
  },
  sprout: {
    tag: "short",
    front: (c) => shape(c, cap(110, 176)) + `<path d="M256 112 V64" ${stroke(6)}/><path d="M256 64 C256 36 292 28 304 40 C300 62 276 70 256 64Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
  },
  helmet: {
    tag: "covered",
    ears: true,
    front: (c) =>
      shape(c, "M132 200 C128 70 384 70 380 200 Q256 168 132 200Z") +
      `<g fill="${c.D}">${[[172, 134], [212, 116], [256, 110], [300, 116], [340, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5"/>`).join("")}</g>`,
  },
  newsboy: {
    tag: "covered",
    front: (c) => shape(c, "M140 176 C140 80 372 80 372 176 Q256 160 140 176Z") + shape(c, "M300 168 Q400 164 414 186 Q352 192 300 182Z") + `<circle cx="256" cy="84" r="9" ${c.A}/>`,
  },
  flame: {
    tag: "short",
    front: (c) =>
      shape(c, "M140 204 C120 150 150 120 150 90 C176 110 184 130 196 150 C196 100 220 70 236 40 C250 80 262 100 270 130 C290 100 296 80 310 60 C320 100 350 120 356 160 C364 130 376 130 378 100 C396 140 390 180 372 204 Q256 172 140 204Z"),
  },
  lampshade: {
    tag: "covered",
    front: (c) => shape(c, "M172 170 L196 70 H316 L340 170 Q256 184 172 170Z") + `<path d="M186 120 H326" fill="none" stroke="${c.D}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>` + `<path d="M326 150 V190" ${stroke(4)}/>`,
  },
  braidCrown: {
    tag: "short",
    front: (c) =>
      Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (i / 8);
        return `<circle cx="${(256 - Math.cos(a) * 124).toFixed(0)}" cy="${(204 - Math.sin(a) * 82).toFixed(0)}" r="17" ${c.A}/>`;
      }).join(""),
  },
  roundBob: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M104 380 C84 190 140 82 256 82 C372 82 428 190 408 380 Q400 420 352 400 H160 Q112 420 104 380Z"),
    front: (c) => shape(c, cap(100, 168)),
  },
  bunLong: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M112 330 C92 140 166 80 256 80 C346 80 420 140 400 330 L408 478 H104Z") + `<circle cx="256" cy="62" r="40" ${c.A}/>`,
    front: (c) => shape(c, cap(104, 168)),
  },
  shag: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M110 330 C90 190 140 84 256 84 C372 84 422 190 402 330 L416 360 L392 372 L404 408 L372 400 L368 436 L330 408 L256 440 L182 408 L144 436 L140 400 L108 408 L120 372 L96 360Z"),
    front: (c) => shape(c, cap(100, 168)) + detail(c, "M170 130 L186 176 M340 130 L326 176"),
  },
  curlyTop: {
    tag: "short",
    front: (c) => circ(c, [[150, 180, 22], [160, 146, 24], [190, 118, 26], [226, 102, 26], [262, 98, 26], [298, 102, 26], [334, 118, 26], [362, 146, 24], [366, 180, 22], [200, 150, 24], [312, 150, 24], [256, 134, 26]]),
  },
  curlyLong: {
    tag: "long",
    ears: true,
    back: (c) => circ(c, [[110, 300, 40], [98, 240, 44], [124, 176, 46], [182, 124, 50], [256, 104, 56], [330, 124, 50], [388, 176, 46], [414, 240, 44], [402, 300, 40], [112, 360, 38], [400, 360, 38], [118, 420, 34], [394, 420, 34]]),
    front: (c) => shape(c, cap(100, 170)),
  },
  puffs: {
    tag: "short",
    front: (c) => `<circle cx="140" cy="110" r="56" ${c.A}/><circle cx="372" cy="110" r="56" ${c.A}/>` + shape(c, cap(104, 168)),
  },
  afroBig: {
    tag: "short",
    back: (c) => circ(c, [[256, 66, 92], [150, 112, 72], [362, 112, 72], [108, 200, 62], [404, 200, 62], [94, 284, 50], [418, 284, 50]]),
    front: (c) => shape(c, cap(100, 172)),
  },
  coils: {
    tag: "short",
    front: (c) => {
      let o = shape(c, cap(98, 172));
      for (let y = 118; y <= 178; y += 20) for (let x = 150; x <= 362; x += 24) {
        if (((x - 256) / 128) ** 2 + ((y - 206) / 100) ** 2 < 1) o += `<circle cx="${x}" cy="${y}" r="8" fill="${c.D}" stroke="none"/>`;
      }
      return o;
    },
  },
  sunburst: {
    tag: "short",
    front: (c) => shape(c, "M132 206 L118 150 L156 168 L160 108 L200 140 L230 80 L256 132 L286 80 L312 140 L352 108 L356 168 L394 150 L380 206 Q256 172 132 206Z"),
  },
  locs: {
    tag: "long",
    ears: true,
    back: (c) =>
      [0, 1, 2, 3].map((i) => `<rect x="${92 + i * 19}" y="220" width="18" height="${230 - (i % 2) * 24}" rx="9" ${c.A}/><rect x="${402 - i * 19}" y="220" width="18" height="${230 - (i % 2) * 24}" rx="9" ${c.A}/>`).join("") +
      shape(c, "M112 260 C100 100 160 80 256 80 C352 80 412 100 400 260Z"),
    front: (c) => shape(c, cap(100, 168)) + detail(c, "M160 130 V170 M210 112 V160 M302 112 V160 M352 130 V170"),
  },
  cornrows: {
    tag: "short",
    front: (c) => shape(c, cap(98, 168)) + detail(c, "M196 124 Q186 160 192 188 M226 112 Q222 156 224 184 M286 112 Q290 156 288 184 M316 124 Q326 160 320 188"),
  },
  boxBraids: {
    tag: "long",
    ears: true,
    back: (c) => tail(c, 104, 240, 5) + tail(c, 132, 232, 5) + tail(c, 408, 240, 5) + tail(c, 380, 232, 5) + shape(c, "M118 250 C100 110 170 80 256 80 C342 80 412 110 394 250Z"),
    front: (c) => shape(c, cap(100, 168)) + detail(c, "M256 100 V162"),
  },
  headband: {
    tag: "short",
    front: (c) => shape(c, cap(100, 172)) + `<path d="M132 166 Q256 118 380 166 V188 Q256 140 132 188Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
  },
  bandana: {
    tag: "covered",
    front: (c) =>
      shape(c, "M130 196 C130 90 382 90 382 196 Q256 164 130 196Z") +
      `<g fill="${c.D}">${[[180, 140], [220, 120], [256, 114], [292, 120], [332, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("")}</g>` +
      `<path d="M382 190 L420 176 L414 214Z" ${c.A}/>`,
  },
  highPony: {
    tag: "long",
    front: (c) => shape(c, cap(100, 168)) + shape(c, "M246 112 C240 40 330 10 372 40 C340 50 330 80 300 118Z"),
  },
  longStraight: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M114 330 C92 140 166 80 256 80 C346 80 420 140 398 330 L408 478 H104Z"),
    front: (c) => shape(c, "M256 98 C176 100 128 160 126 220 Q170 170 256 146Z") + shape(c, "M256 98 C336 100 384 160 386 220 Q342 170 256 146Z"),
  },
  longWavy: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M116 300 C88 140 166 78 256 78 C346 78 424 140 396 300 C380 350 420 380 404 430 C390 470 410 486 392 500 H120 C102 486 122 470 108 430 C92 380 132 350 116 300Z") + detail(c, "M100 360 Q90 400 102 446 M412 360 Q422 400 410 446"),
    front: (c) => shape(c, "M256 96 C170 98 124 164 126 226 Q176 170 256 150Z") + shape(c, "M256 96 C342 98 388 164 386 226 Q336 170 256 150Z"),
  },
  bob: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M106 400 C84 190 140 80 256 80 C372 80 428 190 406 400Z"),
    front: (c) => shape(c, "M128 190 C124 88 388 88 384 190 Q358 198 332 190 Q304 198 276 190 Q248 198 220 190 Q192 198 164 190 Q146 196 128 190Z"),
  },
  bluntBob: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M92 412 L112 252 C124 122 190 78 256 78 C322 78 388 122 400 252 L420 412Z"),
    front: (c) => shape(c, "M124 190 C122 92 390 92 388 190Z"),
  },
  bluntLong: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M96 480 L110 260 C122 122 190 78 256 78 C322 78 390 122 402 260 L416 480Z"),
    front: (c) => shape(c, "M124 190 C122 92 390 92 388 190Z"),
  },
  lob: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M112 360 C88 170 150 80 256 80 C362 80 424 170 400 360 Q430 384 450 372 Q440 404 402 408 H110 Q72 404 62 372 Q82 384 112 360Z"),
    front: (c) => shape(c, "M256 96 C176 98 126 160 126 218 Q172 170 256 150Z") + shape(c, "M256 96 C336 98 386 160 386 218 Q340 170 256 150Z"),
  },
  braids: {
    tag: "long",
    ears: true,
    back: (c) => tail(c, 112, 250, 5) + tail(c, 400, 250, 5) + shape(c, "M118 250 C100 110 170 80 256 80 C342 80 412 110 394 250Z"),
    front: (c) => shape(c, cap(100, 164)) + detail(c, "M256 100 V160"),
  },
  ponytail: {
    tag: "long",
    back: (c) => shape(c, "M372 150 C436 128 480 196 456 290 C444 346 474 384 444 436 C420 404 402 362 414 304 C422 256 396 220 372 196Z"),
    front: (c) => shape(c, cap(100, 164)) + `<rect x="372" y="152" width="22" height="46" rx="8" transform="rotate(-18 383 175)" fill="#fff" stroke="${INK}" stroke-width="5"/>`,
  },
  pigtails: {
    tag: "long",
    back: (c) => tail(c, 94, 250, 4) + tail(c, 418, 250, 4),
    front: (c) => shape(c, cap(100, 164)) + `<rect x="100" y="206" width="30" height="20" rx="8" fill="#fff" stroke="${INK}" stroke-width="5"/><rect x="382" y="206" width="30" height="20" rx="8" fill="#fff" stroke="${INK}" stroke-width="5"/>`,
  },
  sweep: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M114 330 C92 140 166 80 256 80 C346 80 420 140 398 330 L402 440 H110Z"),
    front: (c) => shape(c, "M126 222 C118 108 260 66 352 108 C394 128 392 176 388 200 C330 156 230 156 126 222Z") + detail(c, "M170 150 Q250 108 330 124"),
  },
  turban: {
    tag: "covered",
    ears: true,
    front: (c) => shape(c, "M136 206 C142 88 370 88 376 206 Q256 160 136 206Z") + detail(c, "M164 160 Q256 112 348 160 M196 118 Q256 90 316 118 M256 92 Q236 128 244 164") + `<circle cx="256" cy="140" r="13" fill="#fff" stroke="${INK}" stroke-width="6"/>`,
  },
  beanie: {
    tag: "covered",
    ears: true,
    front: (c) =>
      shape(c, "M132 196 C132 64 380 64 380 196Z") + `<path d="M124 204 Q256 156 388 204 V178 Q256 130 124 178Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + `<circle cx="256" cy="66" r="24" ${c.A}/>` + `<path d="M196 190 V156 M256 184 V140 M316 190 V156" ${stroke(4)}/>`,
  },
  cap: {
    tag: "covered",
    front: (c) => shape(c, cap(94, 156, 138, 374)) + `<path d="M150 186 Q256 198 362 186 Q256 164 150 186Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
  },
  hood: {
    tag: "covered",
    ears: true,
    back: (c) => shape(c, "M256 58 C120 58 78 190 94 320 C104 400 128 470 158 494 H354 C384 470 408 400 418 320 C434 190 392 58 256 58Z"),
    front: (c) => shape(c, "M124 240 C112 116 400 116 388 240 Q388 164 256 152 Q124 164 124 240Z"),
  },
};

const mirror = (d: HairDef): HairDef => ({
  ...d,
  back: d.back && ((c) => `<g transform="translate(512 0) scale(-1 1)">${d.back!(c)}</g>`),
  front: d.front && ((c) => `<g transform="translate(512 0) scale(-1 1)">${d.front!(c)}</g>`),
});
HAIR.sweepL = mirror(HAIR.sweep);
HAIR.quiffL = mirror(HAIR.quiff);
HAIR.ponytailL = mirror(HAIR.ponytail);
HAIR.pixieL = mirror(HAIR.pixie);

export const HAIR_TAGS: Record<string, HairTag> = Object.fromEntries(Object.entries(HAIR).map(([k, v]) => [k, v.tag]));

// ---------------------------------------------------------------- assembly
// Flat skin tones sit after the three line-art fills; a picked hex works too.
export const SKINS: Record<string, string> = {
  light: "#fff",
  halftone: "url(#hs)",
  dense: "url(#ht)",
  ...Object.fromEntries(["#fbe3d0", "#f1c9a5", "#d9a273", "#b57a4d", "#8a5634", "#5a3622"].map((c) => [c, c])),
};
type Pt = [number, number];
const bez = (p: Pt[], t: number): Pt => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]) as Pt;
};
// A filled stroke that changes width along a cubic, like a calligraphy pen.
const taper = (p: Pt[], w0: number, w1: number) => {
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, a = bez(p, t), b = bez(p, Math.min(1, t + 0.01)), c = bez(p, Math.max(0, t - 0.01));
    const dx = b[0] - c[0], dy = b[1] - c[1], len = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
    left.push(`${(a[0] - (dy / len) * w).toFixed(1)} ${(a[1] + (dx / len) * w).toFixed(1)}`);
    right.push(`${(a[0] + (dy / len) * w).toFixed(1)} ${(a[1] - (dx / len) * w).toFixed(1)}`);
  }
  return `<path d="M${left.join("L")}L${right.reverse().join("L")}Z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`;
};
const TOP: Pt[] = [[265, 112], [330, 110], [378, 170], [383, 238]];
const SIDE: Pt[] = [[376, 338], [368, 392], [328, 446], [262, 452]];
const HEAD_FILL = "M265 112 C330 110 378 170 383 238 C384 290 382 318 376 338 C368 392 328 446 262 452 C190 458 138 400 131 306 C125 220 160 138 214 120 C232 114 248 112 265 112Z";
const HEAD_LEFT = "M262 452 C190 458 138 400 131 306 C125 220 160 138 214 120 C232 114 248 112 265 112";
const fillOf2 = (skin: string) => SKINS[skin] ?? (isHex(skin) ? skin : "#fff");
// The right ear opens into the head, so that side of the outline is skipped unless the ear is hidden.
const face = (skin: string, closed: boolean) =>
  `<path d="${HEAD_FILL}" fill="${fillOf2(skin)}" stroke="none"/>` +
  `<path d="${HEAD_LEFT}" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>` +
  taper(TOP, 6.5, 13) +
  taper(SIDE, 11, 6.5) +
  (closed ? `<path d="M383 238 C384 290 382 318 376 338" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` : "");
const classicEars = (skin: string) =>
  `<path d="M131 262 C106 258 88 284 92 306 C95 322 105 331 117 336" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>` +
  `<path d="M379 254 C412 238 430 262 428 292 C426 318 402 334 376 338Z" fill="${fillOf2(skin)}" stroke="none"/>` +
  `<path d="M379 254 C412 238 430 262 428 292 C426 318 402 334 376 338" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

// Both ears are filled so the head outline can run behind them; a pair is the same ear mirrored across the head.
const pairOf = (right: string, left: string, inner = "") => (skin: string) => {
  const fill = fillOf2(skin);
  const one = (d: string) => `<path d="${d}Z" fill="${fill}" stroke="none"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return one(right) + one(left) + inner;
};
const EARS: Record<string, (skin: string) => string> = {
  classic: classicEars,
  round: pairOf("M379 254 C412 238 430 262 428 292 C426 318 402 334 376 338", "M132 254 C99 238 81 262 83 292 C85 318 109 334 135 338"),
  small: pairOf("M379 268 C400 258 414 272 412 292 C410 310 394 322 378 326", "M132 268 C111 258 97 272 99 292 C101 310 117 322 133 326"),
  big: pairOf("M379 236 C430 214 456 254 452 296 C448 336 414 350 374 352", "M132 236 C81 214 55 254 59 296 C63 336 97 350 137 352"),
  pointy: pairOf("M379 262 C400 250 432 210 458 190 C456 236 450 290 430 310 C412 326 396 334 376 338", "M132 262 C111 250 79 210 53 190 C55 236 61 290 81 310 C99 326 115 334 135 338"),
  flat: pairOf("M379 262 C392 256 402 270 400 292 C398 312 388 326 376 332", "M132 262 C119 256 109 270 111 292 C113 312 123 326 135 332"),
  none: () => "",
};

export const SCHEMA_HUMAN: Record<string, string[]> = {
  skin: Object.keys(SKINS),
  ears: Object.keys(EARS),
  eyes: Object.keys(EYES),
  brows: Object.keys(BROWS),
  eyewear: Object.keys(EYEWEAR),
  nose: Object.keys(NOSES),
  mouth: Object.keys(MOUTHS),
  hair: Object.keys(HAIR),
  hairFill: ["black", "grey", "white", ...HAIR_COLOURS],
  accessory: Object.keys(ACCESSORIES),
};

export const DEFAULT_HUMAN: Human = {
  skin: "halftone", ears: "none", hair: "none", hairFill: "black", eyes: "none", brows: "none", eyewear: "none", nose: "none", mouth: "none", accessory: "none",
};

export function hairCtx(fill: string): HairCtx {
  const f = fill ?? "black";
  const colour = fillOf(f);
  return { f, A: `fill="${colour}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"`, D: isDark(colour) ? "#fff" : INK };
}

export function humanLayers(s: Human) {
  const hair = HAIR[s.hair] ?? HAIR.none;
  const c = hairCtx(s.hairFill);
  const sun = SOLID_LENS.has(s.eyewear);
  return {
    hairBack: hair.back?.(c) ?? "",
    ears: hair.ears ? "" : (EARS[s.ears] ?? classicEars)(s.skin),
    face: face(s.skin, !!hair.ears || s.ears === "none"),
    hairFront: hair.front?.(c) ?? "",
    brows: BROWS[s.brows](),
    eyes: sun ? "" : EYES[s.eyes](),
    nose: NOSES[s.nose](),
    mouth: MOUTHS[s.mouth](),
    eyewear: EYEWEAR[s.eyewear](),
    arms: s.eyewear === "none" ? "" : arms,
    accessory: ACCESSORIES[s.accessory](!!hair.ears),
  };
}

export const TILT = "rotate(0)";

export function humanSVG(s: Human): string {
  const l = humanLayers(s);
  return `<g transform="${TILT}">${l.hairBack}${l.ears}${l.face}${l.mouth}${l.hairFront}${l.brows}${l.eyes}${l.nose}${l.eyewear}${l.arms}${l.accessory}</g>`;
}
