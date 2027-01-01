import { kitMotion } from "./kit-motion";
import { render, type Definition, type Measure, type Options } from "./render";

export const PNG_SIZES = [16, 32, 64, 128, 256, 512, 1024, 2048];

// Definition files kept in the repo. CC0 or ISC artwork only: CC BY would need visible credit.
// Face and AI started from DiceBear's "Jonna" and "Gaze".
const LOADERS = {
  "folk": () => import("./styles/folk.json"),
  "kit": () => import("./styles/kit.json"),
  "spark": () => import("./styles/spark.json"),
  "ink": () => import("./styles/ink.json"),
  "crew": () => import("./styles/crew.json"),
  "sketch": () => import("./styles/sketch.json"),
  "sprite": () => import("./styles/sprite.json"),
  "pebble": () => import("./styles/pebble.json"),
  "blob": () => import("./styles/blob.json"),
  "orb": () => import("./styles/orb.json"),
  "mood": () => import("./styles/mood.json"),
  "mono": () => import("./styles/mono.json"),
};

export type StyleId = keyof typeof LOADERS;
export const STYLE_IDS = Object.keys(LOADERS) as StyleId[];
export const isStyle = (id: string): id is StyleId => Object.hasOwn(LOADERS, id);

export type Picks = Record<string, string>;
export type Loaded = Awaited<ReturnType<typeof loadStyle>>;

export async function loadStyle(id: StyleId) {
  const file = (await LOADERS[id]()).default as unknown as Definition;
  const def = id === "kit" ? kitMotion(file) : file;
  const parts = Object.entries(def.components).map(([key, c]) => ({ key, variants: Object.keys(c.variants).sort(), optional: (c.probability ?? 100) < 100 }));
  const colors = Object.entries(def.colors ?? {}).map(([name, c]) => ({ key: `${name}Color`, palette: c.values }));
  // Some styles bring their own backgrounds.
  if (!colors.some((c) => c.key === "backgroundColor")) colors.push({ key: "backgroundColor", palette: ["#b6e3f4", "#c0aede", "#d1d4f9", "#ffd5dc", "#ffdfbf", "#ffffff"] });
  return { def, parts, colors };
}

// Picks are `<part>=<variant|none>` and `<name>Color=<rrggbb>`; anything else is rejected.
export function checkPicks(s: Loaded, picks: Picks): string | null {
  for (const [k, v] of Object.entries(picks)) {
    if (k === "seed") {
      if (v.length > 64) return "seed is longer than 64 characters";
      continue;
    }
    if (k === "animate") {
      if (v !== "1") return "animate must be 1";
      continue;
    }
    if (k === "t") {
      if (!/^\d{1,4}(\.\d{1,3})?$/.test(v)) return "t must be seconds, such as 2.5";
      continue;
    }
    const part = s.parts.find((p) => p.key === k);
    if (part) {
      if (!(v === "none" && part.optional) && !part.variants.includes(v)) return `unknown ${k}`;
    } else if (!s.colors.some((c) => c.key === k)) return `unknown option ${k.slice(0, 40)}`;
    else if (!/^[0-9a-f]{6}$/i.test(v)) return `${k} must be rrggbb`;
  }
  return null;
}

// SVGs inlined on one page share ids, so each drawing gets its own.
function ownIds(svg: string): string {
  let h = 2166136261;
  for (let i = 0; i < svg.length; i++) h = Math.imul(h ^ svg.charCodeAt(i), 16777619);
  const tag = (h >>> 0).toString(36);
  return svg.replace(/(\sid="|url\(#|href="#)([\w-]+)/g, `$1$2-${tag}`);
}

function options(s: Loaded, picks: Picks): Options {
  const variants: Record<string, string | null> = {};
  const colors: Record<string, string> = {};
  for (const [k, v] of Object.entries(picks)) {
    const part = s.parts.find((p) => p.key === k);
    if (part) variants[k] = v === "none" && part.optional ? null : v;
    else if (s.colors.some((c) => c.key === k)) colors[k.slice(0, -5)] = `#${v}`;
  }
  return { seed: picks.seed, variants, colors, animate: picks.animate === "1", t: picks.t === undefined ? undefined : Number(picks.t) };
}

export type Frame = { box?: Measure; transparent?: boolean };
export const draw = (s: Loaded, picks: Picks, frame?: Frame): string => ownIds(render(s.def, { ...options(s, picks), ...frame }).svg);

// How long the movement takes to come back to where it started.
export const loopSeconds = (s: Loaded, picks: Picks): number => render(s.def, { ...options(s, picks), animate: true, t: undefined }).loop;

// What each part actually shows, including the choices the seed made.
export function resolved(s: Loaded, picks: Picks): Picks {
  const { variant } = render(s.def, options(s, picks));
  return Object.fromEntries(s.parts.map((p) => [p.key, variant(p.key) ?? "none"]));
}

export const imagePath = (id: StyleId, picks: Picks, type: "svg" | "png" = "svg", size?: number) =>
  `/s/${id}.${type}?${new URLSearchParams(size ? { ...picks, size: String(size) } : picks)}`;

export const sized = (svg: string, size: number) => svg.replace("<svg ", `<svg width="${size}" height="${size}" `);

// JSON Schema of everything `checkPicks` accepts for one style.
export function optionsSchema(id: StyleId, s: Loaded) {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: `${id} avatar options`,
    type: "object",
    additionalProperties: false,
    properties: Object.fromEntries([
      ["seed", { type: "string", maxLength: 64 }],
      ["size", { type: "integer", enum: PNG_SIZES }],
      ["animate", { type: "string", enum: ["1"], description: "Movement. SVG only; PNG is a still." }],
      ["t", { type: "string", pattern: "^\\d{1,4}(\\.\\d{1,3})?$", description: "One frame of the movement, at this many seconds. SVG and PNG." }],
      ...s.parts.map((p) => [p.key, { type: "string", enum: p.optional ? ["none", ...p.variants] : p.variants }]),
      ...s.colors.map((c) => [c.key, { type: "string", pattern: "^[0-9a-fA-F]{6}$" }]),
    ]),
  };
}

// What each style is, and whose art it is. A new style will not typecheck until it is listed.
export const ABOUT: Record<StyleId, [string, string]> = {
  folk: ["People with hair, glasses and clothes", "DiceBear “Jonna”, CC0"],
  kit: ["Soft icons for tools and teams", "Lucide, ISC"],
  spark: ["Mascots for AI agents", "DiceBear “Gaze”, CC0"],
  ink: ["Black line portraits", "DiceBear, CC0"],
  crew: ["Hand-drawn people", "DiceBear, CC0"],
  sketch: ["Editorial line people", "DiceBear, CC0"],
  sprite: ["Small creatures", "DiceBear, CC0"],
  pebble: ["Thumb characters", "DiceBear, CC0"],
  blob: ["Flat shapes with faces", "DiceBear “Shape Face”, CC0"],
  orb: ["Turning 3D shapes that move", "DiceBear “Gaze 3D”, CC0"],
  mood: ["Round faces with expressions", "DiceBear, CC0"],
  mono: ["Initials from a name or email", "DiceBear, CC0; set in Geist, OFL"],
};
