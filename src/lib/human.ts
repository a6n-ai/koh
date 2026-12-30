// Human face parts. Every feature draws inside its own zone so none can overlap another:
//   hair front  y <= 204      brows   y 204-228     eyes + eyewear  y 239-309
//   nose        y 290-356     mouth   y 366-410     facial hair     y >= 360
// Nothing here is traced from another product; the shapes are original.
import { isDark, isHex } from "./color";
import { POSES_HUMAN, POSE_TURN } from "./pose";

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


// Extra eye styles. Each is drawn once for the right eye with its outer side at +x, then mirrored for the left (see side).
const side = (x: number, s: number, inner: string) => `<g transform="translate(${x} ${EYE.cy}) scale(${s} 1)">${inner}</g>`;
const sidePair = (inner: (s: number) => string) => side(E1, -1, inner(-1)) + side(E2, 1, inner(1));
const fillInk = (d: string) => `<path d="${d}" fill="${INK}"/>`;
const strokeD = (d: string, w = 5) => `<path d="${d}" ${stroke(w)}/>`;
const dotC = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK}"/>`;
const LID = "M-15 -3 Q0 -12 15 -3 Q0 -6 -15 -3Z";
const lidWithPupil = (extra = "") => fillInk(LID) + dotC(0, 5, 6.5) + extra;
const TEAR = "M0 -8 Q-8 2 0 9 Q8 2 0 -8Z";

// These eyes are marks across the face (a mask, a patch, a third eye, a bar), so they cannot sit inside a lens by design.
export const WIDE_EYES = new Set(["trio", "patch", "mask", "bar"]);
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
  tick: () => sidePair(() => fillInk("M-14 -3 Q0 -10 15 -4 Q2 0 -14 -3Z") + dotC(-7, 8, 3.5)),
  hookDown: () => sidePair(() => fillInk("M-10 -9 H8 Q12 6 3 13 Q-5 14 -6 6 Q-2 8 0 4 L-10 -4Z")),
  archDot: () => sidePair(() => strokeD("M-12 4 Q-12 -12 3 -12 Q13 -11 14 0", 6) + dotC(-12, 6, 5)),
  cornerL: () => sidePair(() => fillInk("M-14 -9 L11 -7 Q15 -6 13 -1 L11 11 L5 11 L6 -1 L-14 -3Z")),
  hookArc: () => sidePair(() => strokeD("M-10 6 Q-10 -10 4 -10 Q12 -10 14 -2", 6) + dotC(-10, 8, 4.5)),
  lidSwoosh: () => sidePair(() => fillInk("M-3 -9 Q-12 4 -3 13 Q8 14 10 2 Q10 -6 -3 -9Z") + fillInk("M-15 -6 Q2 -16 17 -3 Q4 -8 -15 -6Z")),
  tiltOval: () => sidePair(() => `<ellipse cx="0" cy="0" rx="6" ry="13" transform="rotate(16)" fill="${INK}"/>`),
  lidAsym: () => sidePair((s) => fillInk(`M-15 -3 Q0 -13 16 ${s > 0 ? 3 : -7} Q2 -6 -15 -3Z`) + dotC(0, 5, 6.5)),
  cupLid: () => sidePair(() => strokeD("M-14 -4 Q0 15 14 -4", 9)),
  dashPupil: () => sidePair(() => fillInk("M-13 -4 Q0 -10 13 -3 Q0 -3 -13 -4Z") + dotC(1, 6, 4)),
  winkLash: () => side(E1, -1, strokeD("M-13 0 Q0 10 13 0", 5) + strokeD("M11 -2 l5 -4 M8 2 l8 -2", 3.2)) + side(E2, 1, lidWithPupil(strokeD("M13 -5 l5 -4 M15 -1 l6 -2", 3.2))),
  ringSolid: () => side(E1, -1, `<circle r="12" fill="#fff" stroke="${INK}" stroke-width="5"/>` + dotC(1, 1, 4.5)) + side(E2, 1, dotC(0, 0, 11)),
  pip: () => sidePair(() => `<ellipse rx="4" ry="6.5" transform="rotate(-16)" fill="${INK}"/>`),
  curlDot: () => sidePair(() => dotC(-1, 5, 7) + strokeD("M-12 -5 Q0 -17 14 -7", 5)),
  tBar: () => sidePair(() => strokeD("M-15 -8 H15", 8) + strokeD("M0 -8 V8", 7)),
  mixTick: () => side(E1, -1, strokeD("M-6 8 L7 -10", 6) + dotC(-7, 9, 4)) + side(E2, 1, strokeD("M-15 -8 H15", 8) + strokeD("M0 -8 V8", 7)),
  droopDots: () => sidePair(() => strokeD("M-12 -4 Q0 8 12 -4", 5) + dotC(-4, 6, 2.6) + dotC(5, 8, 2.6)),
  ticked: () => sidePair(() => strokeD("M-10 -1 Q0 8 10 -1", 5) + strokeD("M13 -6 L19 -2 L13 2", 3.5)),
  lidTick: () => sidePair(() => lidWithPupil(strokeD("M15 -4 L19 -1 L15 2", 3.2))),
  lidDots: () => sidePair(() => lidWithPupil(dotC(-6, 13, 2) + dotC(0, 16, 2) + dotC(6, 13, 2))),
  lidHatch: () => sidePair(() => lidWithPupil(strokeD("M-11 13 l6 -3 M-3 15 l6 -3 M5 13 l6 -3", 3))),
  freckleEyes: () => sidePair(() => dotC(0, -3, 7) + dotC(-9, 10, 2) + dotC(-3, 14, 2) + dotC(4, 10, 2) + dotC(10, 14, 2)),
  wingLash: () => sidePair(() => fillInk("M-15 4 Q-2 -11 13 -6 L20 -13 L19 0 Q4 7 -15 4Z") + dotC(-1, 7, 5)),
  slash: () => sidePair(() => strokeD("M-10 -9 L10 9", 6)),
  tinyLid: () => sidePair(() => strokeD("M-9 0 Q0 -5 9 0", 6) + dotC(0, 6, 3)),
  scowl: () => sidePair(() => fillInk("M-17 -10 L-10 -3 Q0 -8 10 -3 L17 -12 L17 -1 Q0 -12 -17 -1Z") + dotC(0, 6, 7)),
  moon: () => sidePair(() => `<ellipse cx="0" cy="2" rx="12" ry="16" fill="${INK}"/><path d="M-8 -7 Q-4 -13 1 -11 Q-6 -7 -9 4Z" fill="#fff"/>`),
  moonSmall: () => sidePair(() => `<ellipse cx="0" cy="2" rx="8" ry="10" fill="${INK}"/><path d="M-5 -4 Q-2 -8 1 -7 Q-4 -4 -6 3Z" fill="#fff"/>`),
  oneOh: () => side(E1, -1, strokeD("M-5 -9 L2 -13 V12", 4.5)) + side(E2, 1, `<circle r="9" fill="#fff" stroke="${INK}" stroke-width="4.5"/>`),
  weep: () => sidePair(() => dotC(0, -4, 7) + strokeD("M-9 -12 Q-14 -4 -8 -1", 4) + `<g fill="${INK}"><g transform="translate(-5 11) scale(.45)"><path d="${TEAR}"/></g><g transform="translate(5 8) scale(.45)"><path d="${TEAR}"/></g><g transform="translate(0 15) scale(.4)"><path d="${TEAR}"/></g></g>`),
  dashDrop: () => side(E1, -1, strokeD("M-9 0 H9", 5.5)) + side(E2, 1, `<path d="${TEAR}" transform="scale(1.05) translate(0 1)" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`),
  cross: () => sidePair(() => strokeD("M-8 -8 L8 8 M8 -8 L-8 8", 5)),
  trio: () => sidePair(() => lidWithPupil()) + `<g transform="translate(256 254) scale(.8)">${fillInk(LID)}${dotC(0, 5, 6.5)}</g>`,
  heart: () => sidePair(() => fillInk("M0 11 C-17 -1 -12 -15 0 -8 C12 -15 17 -1 0 11Z")),
  bud: () => sidePair(() => strokeD("M-9 9 V-1 Q-9 -12 0 -12 Q9 -12 9 -1 V9", 5) + strokeD("M0 -3 V9", 4.5)),
  budSmall: () => sidePair(() => strokeD("M-7 8 V0 Q-7 -9 0 -9 Q7 -9 7 0 V8", 4.5) + strokeD("M0 -2 V8", 4)),
  streams: () => sidePair(() => strokeD("M-9 -3 Q0 -10 9 -3", 4.5) + `<path d="M-3 5 q-2 5 -1 8 M5 5 q-1 5 1 8" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="5 6"/>`),
  bar: () => `<rect x="228" y="253" width="56" height="13" rx="5" fill="${INK}"/>`,
  patch: () => side(E1, -1, dotC(0, 0, 14)) + `<path d="M182 250 L232 294" ${stroke(4)}/>` + side(E2, 1, lidWithPupil()),
  mask: () => `<path d="M180 258 Q248 246 314 258 L314 286 Q248 298 180 286Z" fill="${INK}"/><path d="M314 262 L331 252 L330 280 L314 278Z" fill="${INK}"/><g fill="#fff"><ellipse cx="206" cy="272" rx="14" ry="6"/><ellipse cx="294" cy="272" rx="14" ry="6"/></g>${dotC(206, 272, 3.2)}${dotC(294, 272, 3.2)}`,
};

// ---------------------------------------------------------------- brows (band y 204-228)
const browPair = (l: string, r: string, w: number) =>
  `<path d="${l} ${r}" ${stroke(w)}/>`;

// Extra brow styles. The left brow is drawn in place and the right one is its mirror across x = 256.
const mirrorBrow = (inner: string) => `<g transform="translate(512 0) scale(-1 1)">${inner}</g>`;
const bst = (d: string, w = 5) => `<path d="${d}" ${stroke(w)}/>`;
const bfill = (d: string) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const both = (left: string) => left + mirrorBrow(left);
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
  curlTwo: () => both(bst("M172 224 Q172 212 183 212 Q193 212 193 220 Q193 226 186 225 Q181 224 183 219", 4) + bst("M193 219 Q210 214 228 219", 4)),
  softArch: () => both(bst("M166 226 Q198 206 236 222", 4)),
  archLow: () => both(bst("M166 224 Q200 214 236 222", 4)),
  tinyWave: () => both(bst("M192 220 Q200 213 208 220 T224 220", 3.5)),
  archUneven: () => bst("M166 226 Q198 206 236 218", 4) + bst("M276 224 Q310 214 346 226", 4),
  dashSlash: () => bst("M170 222 H232", 9) + bst("M290 212 L318 226", 7),
  wedgeV: () => both(bfill("M172 218 L232 230 L228 222 Z")),
  vMark: () => bst("M246 214 L256 226 L266 214", 5),
  waveOne: () => bst("M214 222 Q226 212 238 220 T262 220 T298 216", 4),
  curlOne: () => bst("M222 224 Q236 210 252 218 Q244 228 238 220 Q244 212 258 218 Q274 224 292 214", 4),
  curlWave: () => bst("M206 222 Q214 214 224 220 T244 220 Q252 210 262 218 Q254 226 250 220 Q256 214 268 220 T300 218", 4),
  squiggle: () => bst("M204 224 l10 -12 l10 12 l10 -12 l10 12 q10 -8 16 -2 q8 6 18 -6 q8 -8 14 4", 4),
  scribble: () => bst("M236 222 Q244 210 252 220 Q258 226 262 216 Q268 208 276 220", 3.5),
  lozenge: () => `<ellipse cx="256" cy="220" rx="26" ry="6" fill="${INK}"/>`,
  bushy: () => bfill("M212 226 Q216 214 226 216 Q232 210 240 216 Q248 210 256 216 Q264 210 272 216 Q280 210 286 216 Q296 214 300 226 Q256 230 212 226Z"),
  batArch: () => bfill("M206 228 Q256 204 306 228 Q256 216 206 228Z"),
  barDown: () => bst("M210 212 H302 M210 212 Q206 214 206 226 M302 212 Q306 214 306 226", 7),
  lineOne: () => bst("M222 220 H290", 4),
  bat: () => bfill("M212 222 Q218 212 232 214 Q248 216 256 228 Q264 216 280 214 Q294 212 300 222 Q276 216 256 230 Q236 216 212 222Z"),
  triple: () => bst("M222 212 H290 M214 220 H298 M222 228 H290", 3.5),
  hatchDash: () => both(bst("M170 222 H186 l5 -8 l5 8 l5 -8 l5 8 H232", 4)),
  tripleWave: () => bst("M212 212 Q224 206 236 212 T260 212 T300 212 M208 220 Q222 214 236 220 T262 220 T304 220 M212 228 Q224 222 236 228 T260 228 T300 228", 3.5),
  flame: () => bfill("M214 228 Q214 220 222 220 Q220 214 226 212 Q228 218 232 218 Q234 212 240 210 Q242 216 246 216 Q250 210 256 210 Q262 210 266 216 Q270 216 272 210 Q278 212 280 218 Q284 218 286 212 Q292 214 290 220 Q298 220 298 228 Q256 232 214 228Z"),
  wedgeSlant: () => bfill("M174 220 Q206 216 234 228 Q206 228 174 220Z") + bst("M278 220 Q310 212 346 216", 4),
  plank: () => both(bfill("M168 224 Q198 214 236 218 L236 224 Q200 220 168 224Z")),
  fuzz: () => both(bst("M168 224 l6 -5 l4 4 l6 -5 l4 4 l6 -5 l4 4 l6 -5 l4 4 l6 -5 l4 4 l6 -4", 4)),
  blobs: () => both(`<ellipse cx="206" cy="220" rx="26" ry="8" fill="${INK}"/>`),
  arcDown: () => bst("M170 218 Q202 210 236 222", 4) + bst("M276 218 Q310 214 344 224", 4),
  wedge: () => both(bfill("M170 226 Q196 210 236 216 Q202 218 170 226Z")),
  blobSmall: () => bfill("M170 224 Q196 210 236 214 Q216 224 170 224Z") + `<ellipse cx="316" cy="218" rx="14" ry="5" fill="${INK}"/>`,
  arcBig: () => both(bst("M164 224 Q200 206 238 222", 3.5)),
  commaBlob: () => bfill("M172 224 Q192 208 230 214 Q204 218 172 224Z") + `<ellipse cx="312" cy="218" rx="14" ry="5" fill="${INK}"/>`,
  ripple: () => both(bst("M168 222 Q182 214 196 222 T224 222 T238 220", 3.5)),
  curlEnd: () => bst("M168 222 Q196 222 226 214 Q238 210 236 220 Q232 224 228 218", 4) + bst("M276 222 Q308 208 346 220", 4),
  lines: () => both(bst("M172 220 H234", 3.5)),
  dashes: () => both(bst("M196 220 H226", 5)),
  diagWedge: () => bfill("M172 218 Q204 218 234 229 Q204 224 172 218Z") + bst("M276 220 Q310 214 346 222", 4),
  diagLong: () => both(bst("M170 218 L236 230", 4)),
  teardrop: () => both(bfill("M170 220 Q190 208 232 216 Q196 226 170 220Z")),
  dots: () => both(`<ellipse cx="204" cy="220" rx="11" ry="9" fill="${INK}"/>`),
  specks: () => both(bst("M208 222 H224", 4)),
  longThin: () => both(bst("M166 222 Q200 214 238 222", 3)),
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
// The hairline is drawn as a row of uneven locks unless `fringe` is off (hats and buzz cuts stay smooth).
const LOCK_DROP = [0, 5, 2, 6, 1, 4, 3, 5];
const LOCK_DEEP = [24, 14, 28, 18, 26, 12, 22, 16];
const cap = (peak: number, hl: number, x0 = 132, x1 = 380, fringe = true) => {
  const t = 212 - (212 - peak) / 0.75;
  const top = `M${x0} 208 C${x0} ${t} ${x1} ${t} ${x1} 208`;
  if (!fringe) return `${top} Q256 ${hl} ${x0} 208Z`;
  const at = (u: number) => {
    const v = 1 - u;
    return [v * v * x1 + 2 * v * u * 256 + u * u * x0, v * v * 208 + 2 * v * u * hl + u * u * 208];
  };
  let d = top;
  for (let i = 1; i <= 8; i++) {
    const [tx, ty] = at(i / 8), [vx, vy] = at((i - 0.5) / 8);
    d += ` Q${vx.toFixed(0)} ${(vy - LOCK_DEEP[i % 8]).toFixed(0)} ${tx.toFixed(0)} ${(i === 8 ? ty : ty - LOCK_DROP[i % 8]).toFixed(0)}`;
  }
  return `${d}Z`;
};
const tail = (c: HairCtx, x: number, y0: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const cx = x + (i % 2 ? 8 : -8), cy = y0 + i * 44;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${24 - i * 2}" ry="${28 - i}" transform="rotate(${i % 2 ? 14 : -14} ${cx} ${cy})" ${c.A}/>`;
  }).join("");

// Curly hair as one lumpy outline: arcs bulging outward between points, each a slightly different size, like curls drawn by hand.
const ring = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, k = 1 + 0.045 * Math.sin(i * 2.7 + a0);
    return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)] as Pt;
  });
const hairline = (hl: number, x0 = 132, x1 = 380, n = 6): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, v = 1 - u;
    return [v * v * x1 + 2 * v * u * 256 + u * u * x0, v * v * 208 + 2 * v * u * hl + u * u * 208] as Pt;
  });
const puff = (pts: Pt[], closed = false) => {
  const list = closed ? [...pts.slice(0, -1), pts[0]] : pts;
  let d = `M${list[0][0].toFixed(0)} ${list[0][1].toFixed(0)}`;
  for (let i = 1; i < list.length; i++) {
    const [ax, ay] = list[i - 1], [bx, by] = list[i], r = Math.hypot(bx - ax, by - ay) * (0.56 + 0.1 * ((i * 5) % 4) / 3);
    d += ` A${r.toFixed(0)} ${r.toFixed(0)} 0 0 1 ${bx.toFixed(0)} ${by.toFixed(0)}`;
  }
  return `${d}Z`;
};
const curls = (cx: number, cy: number, rx: number, ry: number, n: number) => puff(ring(cx, cy, rx, ry, 0, 360, n), true);
const curlCap = (cy: number, ry: number, n: number, hl = 136) => puff([...ring(256, cy, 130, ry, 180, 360, n), ...hairline(hl, 126, 386, 5).slice(1)]);

type HairDef = { tag: HairTag; ears?: boolean; back?: (c: HairCtx) => string; front?: (c: HairCtx) => string };
export const HAIR: Record<string, HairDef> = {
  none: { tag: "short" },
  buzz: { tag: "short", front: (c) => shape(c, cap(106, 176, 132, 380, false)) },
  crop: { tag: "short", front: (c) =>
      shape(c, "M126 204 C108 128 150 76 214 66 C236 52 270 56 288 66 C358 72 398 122 386 204 L372 198 Q360 166 346 194 Q334 168 314 188 Q300 164 282 192 Q266 162 250 186 Q232 162 216 192 Q200 166 182 188 Q168 166 152 196 Q140 184 126 204Z"),
  },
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
      shape(c, "M130 206 C112 108 188 56 280 64 C376 72 402 140 384 206 Q372 180 352 172 Q340 150 318 156 Q300 120 262 150 Q238 126 212 160 Q178 150 130 206Z") + shape(c, "M250 76 C238 28 322 8 368 38 C332 40 312 62 300 92Z"),
  },
  sidePart: {
    tag: "short",
    front: (c) => shape(c, "M128 204 C112 120 158 74 224 66 C300 56 392 84 386 204 Q372 168 342 170 Q312 138 274 160 Q238 132 214 154 Q182 168 128 204Z") + detail(c, "M196 112 Q214 142 214 156"),
  },
  bowl: {
    tag: "short",
    front: (c) => shape(c, "M126 196 C116 88 392 88 386 196 L368 186 L356 198 L338 182 L322 196 L300 178 L282 194 L262 180 L244 196 L224 180 L204 194 L188 182 L168 196 L152 184 L126 196Z"),
  },
  pixie: {
    tag: "short",
    front: (c) =>
      shape(c, "M120 212 C104 118 170 64 246 60 C336 56 398 104 386 192 C368 152 342 146 316 158 C282 112 232 126 204 168 C176 150 144 168 120 212Z"),
  },
  curlyShort: {
    tag: "short",
    front: (c) => shape(c, curlCap(190, 96, 8)),
  },
  wavyShort: {
    tag: "short",
    front: (c) =>
      shape(c, "M134 204 C126 100 196 70 250 72 C254 52 288 54 298 72 C354 80 388 122 380 204 Q352 170 322 192 Q292 162 258 188 Q224 160 192 192 Q160 170 134 204Z"),
  },
  flatTop: {
    tag: "short",
    front: (c) => shape(c, "M140 204 L144 106 L152 96 L222 100 L296 94 L360 99 L370 108 L372 204 L360 188 L338 192 L316 178 L290 190 L262 174 L236 190 L206 178 L180 190 L158 186Z"),
  },
  mohawk: {
    tag: "short",
    front: (c) => shape(c, "M222 196 L224 120 L232 96 L238 70 L250 84 L256 44 L266 80 L276 62 L282 96 L290 120 L292 196 Q256 178 222 196Z"),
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
    back: (c) => shape(c, curls(256, 176, 172, 140, 13)),
    front: (c) => shape(c, cap(100, 174)),
  },
  cloud: {
    tag: "long",
    back: (c) => shape(c, curls(256, 200, 208, 156, 16)),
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
    back: (c) => shape(c, curls(256, 232, 164, 160, 14)),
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
    back: (c) => shape(c, "M104 380 C84 190 140 82 256 82 C372 82 428 190 408 380 L398 410 L380 392 L360 408 L336 394 H176 L152 408 L132 392 L114 410Z"),
    front: (c) => shape(c, cap(100, 168)),
  },
  bunLong: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M112 330 C92 140 166 80 256 80 C346 80 420 140 400 330 L408 470 L394 484 L366 474 L336 486 L300 476 L256 488 L208 476 L168 486 L138 474 L116 484 L104 470Z") + `<circle cx="256" cy="62" r="40" ${c.A}/>`,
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
    front: (c) => shape(c, curlCap(186, 90, 12, 132)),
  },
  curlyLong: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, curls(256, 262, 166, 212, 18)),
    front: (c) => shape(c, cap(100, 170)),
  },
  puffs: {
    tag: "short",
    front: (c) => shape(c, curls(140, 112, 58, 58, 7)) + shape(c, curls(372, 112, 58, 58, 7)) + shape(c, cap(104, 168)),
  },
  afroBig: {
    tag: "short",
    back: (c) => shape(c, curls(256, 166, 204, 164, 15)),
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
    back: (c) => shape(c, "M114 330 C92 140 166 80 256 80 C346 80 420 140 398 330 L408 470 L396 486 L368 474 L338 488 L300 476 L256 490 L210 476 L170 488 L140 474 L116 486 L104 470Z"),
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
    back: (c) => shape(c, "M106 396 C84 190 140 80 256 80 C372 80 428 190 406 396 L394 414 L380 394 L362 410 L340 396 H172 L150 410 L134 394 L118 414Z"),
    front: (c) => shape(c, "M128 190 C124 88 388 88 384 190 Q358 198 332 190 Q304 198 276 190 Q248 198 220 190 Q192 198 164 190 Q146 196 128 190Z"),
  },
  bluntBob: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M92 408 L112 252 C124 122 190 78 256 78 C322 78 388 122 400 252 L420 406 L402 416 L376 408 L346 418 L300 410 L256 420 L210 410 L164 418 L130 408 L108 416Z"),
    front: (c) => shape(c, "M124 190 C122 92 390 92 388 190Z"),
  },
  bluntLong: {
    tag: "long",
    ears: true,
    back: (c) => shape(c, "M96 474 L110 260 C122 122 190 78 256 78 C322 78 390 122 402 260 L416 476 L398 488 L370 478 L336 490 L296 480 L256 490 L214 480 L172 490 L140 478 L112 488Z"),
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
    back: (c) => shape(c, "M114 330 C92 140 166 80 256 80 C346 80 420 140 398 330 L402 436 L388 450 L360 438 L330 452 L290 440 L250 452 L208 440 L170 452 L138 438 L116 450 L110 436Z"),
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
    front: (c) => shape(c, cap(94, 156, 138, 374, false)) + `<path d="M150 186 Q256 198 362 186 Q256 164 150 186Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
  },
  hood: {
    tag: "covered",
    ears: true,
    back: (c) => shape(c, "M256 58 C120 58 78 190 94 320 C104 400 128 470 158 494 H354 C384 470 408 400 418 320 C434 190 392 58 256 58Z"),
    front: (c) => shape(c, "M124 240 C112 116 400 116 388 240 Q388 164 256 152 Q124 164 124 240Z"),
  },
};

// Strands drawn inside the hair mass, like the pen lines a cartoonist adds to show how a lock flows.
// They are clipped to the hair shapes found in the layer, so every style gets them without being redrawn.
const NO_STRANDS = new Set(["headphones", "headband", "bandana", "helmet", "sprout", "newsboy", "lampshade", "turban", "beanie", "cap", "hood", "coils", "braidCrown", "flame", "sunburst", "spiky"]);
const seedOf = (str: string) => {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33 + str.charCodeAt(i)) >>> 0;
  return h;
};
const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const SHAPE = /<(?:path|circle|ellipse|rect)\b[^>]*?\/>/g;
const BARE = / (?:fill|stroke|stroke-width|stroke-linejoin|stroke-linecap|opacity)="[^"]*"/g;
function strandsOf(kind: "crown" | "fall" | "curl", rnd: () => number, col: string, op: string): string {
  const ink = (path: string, w0: number, w1: number) => taper(path as never, w0, w1, col).replace("<path ", `<path ${op} `);
  let out = "";
  if (kind === "curl") {
    for (let y = 86; y < 300; y += 44)
      for (let x = 104; x < 420; x += 50) {
        const cx = x + rnd() * 20 - 10, cy = y + rnd() * 18 - 9, r = 6 + rnd() * 3, a = rnd() * 360;
        out += `<path d="M${cx.toFixed(0)} ${cy.toFixed(0)} a${r.toFixed(0)} ${r.toFixed(0)} 0 1 1 ${r.toFixed(0)} ${(r * 0.8).toFixed(0)}" transform="rotate(${a.toFixed(0)} ${cx.toFixed(0)} ${cy.toFixed(0)})" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round" ${op}/>`;
      }
    return out;
  }
  if (kind === "crown") {
    // Locks sweep from a parting near the crown out over each side and stop short of the edge.
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const j = () => (rnd() - 0.5) * 8, reach = 0.6 + rnd() * 0.4;
        const pts: Pt[] = [
          [256 + side * (14 + k * 10) + j(), 84 + k * 3],
          [256 + side * (60 + k * 18) + j(), 74 + k * 4],
          [256 + side * (104 + k * 16) + j(), 100 + k * 8],
          [256 + side * (112 + k * 16 * reach) + j(), (132 + k * 12) * reach + 40 + j()],
        ];
        out += ink(pts as never, 4.5, 1.2);
      }
    return out;
  }
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 2 - 1, j = () => (rnd() - 0.5) * 14;
    const pts: Pt[] = [[256 + t * 96 + j(), 130 + rnd() * 20], [256 + t * 140 + j(), 210], [256 + t * 150 + j(), 310], [256 + t * 140 + j(), 360 + rnd() * 80]];
    out += ink(pts as never, 5.5, 1.2);
  }
  return out;
}
function textured(layer: string, c: HairCtx, back: boolean, forceCurl: boolean): string {
  if (!layer) return layer;
  const fillAttr = c.A.match(/fill="[^"]*"/)![0];
  const shapes = (layer.match(SHAPE) ?? []).filter((m) => m.includes(fillAttr));
  if (!shapes.length) return layer;
  const geom = shapes.map((m) => m.replace(BARE, "")).join("");
  const cluster = shapes.filter((m) => m.startsWith("<circle") || m.startsWith("<ellipse")).length >= 4;
  const kind = cluster || forceCurl ? "curl" : back ? "fall" : "crown";
  const id = `hc${seedOf(geom + kind).toString(36)}`;
  const strands = strandsOf(kind, seeded(seedOf(geom)), c.D, c.D === "#fff" ? 'opacity=".62"' : "");
  const outline = cluster ? "" : shapes.map((m) => m.replace(fillAttr, 'fill="none"')).join("");
  return `${layer}<clipPath id="${id}">${geom}</clipPath><g clip-path="url(#${id})">${strands}</g>${outline}`;
}
const CURLY = new Set(["curlyShort", "curlyTop", "curlyBob", "curlyLong", "afro", "afroBig", "cloud", "puffs"]);
for (const [name, d] of Object.entries(HAIR)) {
  if (d.tag === "covered" || NO_STRANDS.has(name)) continue;
  const wrap = (layer: ((c: HairCtx) => string) | undefined, back: boolean) => layer && ((c: HairCtx) => textured(layer(c), c, back, CURLY.has(name) && (back || name === "curlyShort" || name === "curlyTop")));
  HAIR[name] = { ...d, back: wrap(d.back, true), front: wrap(d.front, false) };
}

const unId = (str: string) => str.replace(/\bhc([0-9a-z]+)/g, "hm$1");
const mirror = (d: HairDef): HairDef => ({
  ...d,
  back: d.back && ((c) => `<g transform="translate(512 0) scale(-1 1)">${unId(d.back!(c))}</g>`),
  front: d.front && ((c) => `<g transform="translate(512 0) scale(-1 1)">${unId(d.front!(c))}</g>`),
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
const taper = (p: Pt[], w0: number, w1: number, col = INK) => {
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, a = bez(p, t), b = bez(p, Math.min(1, t + 0.01)), c = bez(p, Math.max(0, t - 0.01));
    const dx = b[0] - c[0], dy = b[1] - c[1], len = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
    left.push(`${(a[0] - (dy / len) * w).toFixed(1)} ${(a[1] + (dx / len) * w).toFixed(1)}`);
    right.push(`${(a[0] + (dy / len) * w).toFixed(1)} ${(a[1] - (dx / len) * w).toFixed(1)}`);
  }
  return `<path d="M${left.join("L")}L${right.reverse().join("L")}Z" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round"/>`;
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
  `<path d="M132 266 C111 260 98 276 100 294 C102 312 117 324 134 328" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>` +
  `<path d="M379 266 C400 260 413 276 411 294 C409 312 394 324 377 328Z" fill="${fillOf2(skin)}" stroke="none"/>` +
  `<path d="M379 266 C400 260 413 276 411 294 C409 312 394 324 377 328" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

// Both ears are filled so the head outline can run behind them; a pair is the same ear mirrored across the head.
const pairOf = (right: string, left: string, inner = "") => (skin: string) => {
  const fill = fillOf2(skin);
  const one = (d: string) => `<path d="${d}Z" fill="${fill}" stroke="none"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return one(right) + one(left) + inner;
};
const EARS: Record<string, (skin: string) => string> = {
  classic: classicEars,
  round: pairOf("M379 264 C402 256 414 272 412 292 C410 312 396 324 378 330", "M132 264 C109 256 97 272 99 292 C101 312 115 324 133 330"),
  small: pairOf("M379 272 C393 266 403 278 401 292 C399 306 390 316 378 320", "M132 272 C118 266 108 278 110 292 C112 306 121 316 133 320"),
  big: pairOf("M379 258 C410 246 426 270 424 294 C422 316 404 330 376 334", "M132 258 C101 246 85 270 87 294 C89 316 107 330 135 334"),
  pointy: pairOf("M379 264 C398 254 422 222 440 206 C440 244 434 290 420 306 C406 320 392 330 376 336", "M132 264 C113 254 89 222 71 206 C71 244 77 290 91 306 C105 320 119 330 135 336"),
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
  pose: POSES_HUMAN,
};

export const DEFAULT_HUMAN: Human = {
  skin: "halftone", ears: "none", hair: "none", hairFill: "black", eyes: "none", brows: "none", eyewear: "none", nose: "none", mouth: "none", accessory: "none", pose: "none",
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
  // A turned head slides the features toward one side; the nose travels furthest, the mouth least.
  const turn = POSE_TURN[s.pose] ?? 0;
  const slide = (inner: string, k: number) => (inner && turn ? `<g transform="translate(${(turn * k).toFixed(1)} 0)">${inner}</g>` : inner);
  return {
    hairBack: hair.back?.(c) ?? "",
    ears: hair.ears ? "" : (EARS[s.ears] ?? classicEars)(s.skin),
    face: face(s.skin, !!hair.ears || s.ears === "none"),
    hairFront: hair.front?.(c) ?? "",
    brows: slide(BROWS[s.brows](), 1),
    eyes: slide(sun ? "" : EYES[s.eyes](), 1),
    nose: slide(NOSES[s.nose](), 1.5),
    mouth: slide(MOUTHS[s.mouth](), 0.8),
    eyewear: slide(EYEWEAR[s.eyewear](), 1),
    arms: s.eyewear === "none" ? "" : slide(arms, 1),
    accessory: ACCESSORIES[s.accessory](!!hair.ears),
  };
}

export const TILT = "rotate(0)";

export function humanSVG(s: Human): string {
  const l = humanLayers(s);
  return `<g transform="${TILT}">${l.hairBack}${l.ears}${l.face}${l.mouth}${l.hairFront}${l.brows}${l.eyes}${l.nose}${l.eyewear}${l.arms}${l.accessory}</g>`;
}
