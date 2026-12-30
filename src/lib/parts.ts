import { DEFAULT_HUMAN, INK, SCHEMA_HUMAN, humanSVG } from "./human";
import { DEFAULT_AI, DEFAULT_TOOL, GRAD_DEFS, SCHEMA_AI, SCHEMA_TOOL, aiSVG, toolSVG } from "./mascot";

export { humanSVG, aiSVG, toolSVG };

const noneFirst = (s: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.includes("none") ? ["none", ...v.filter((o) => o !== "none")] : v]));
export const SCHEMA = { human: noneFirst(SCHEMA_HUMAN), ai: noneFirst(SCHEMA_AI), tool: noneFirst(SCHEMA_TOOL) };
export const DEFAULTS = { human: DEFAULT_HUMAN, ai: DEFAULT_AI, tool: DEFAULT_TOOL };
export const BGS = ["transparent", "#ffffff", "#ffe3ec", "#fff3d6", "#e2f7e9", "#e6e0ff", "#3a1fc4", "#14102e", ...Array.from({ length: 8 }, (_, i) => `grad${i}`)];

export const DEFS = `<defs>
<pattern id="ht" width="7.5" height="7.5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="7.5" height="7.5" fill="#fff"/><circle cx="2.2" cy="2.2" r="2.3" fill="${INK}"/></pattern>
<pattern id="hs" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="5" height="5" fill="#fff"/><circle cx="1.5" cy="1.5" r="1.15" fill="${INK}"/></pattern>
<pattern id="htl" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="11" height="11" fill="#fff"/><circle cx="2.6" cy="2.6" r="1.7" fill="${INK}"/></pattern>
${GRAD_DEFS}<filter id="kohInk" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="8" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="9" result="g"/><feDisplacementMap in="d" in2="g" scale="1.6" xChannelSelector="G" yChannelSelector="B"/></filter>
</defs>`;

export function hash(s: string) {
  let h = 2166136261;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length)];

// Extras a person may leave off; every other category always gets a real part when randomised.
const OPTIONAL = new Set(["eyewear", "accessory", "top", "side", "extra", "ears"]);
export function pickRandom(r: () => number, key: string, options: string[]): string {
  const real = options.filter((o) => o !== "none");
  if (!real.length) return options[0];
  if (options.includes("none") && OPTIONAL.has(key) && r() < 0.5) return "none";
  return pick(r, real);
}
