import { Avatar, OptionsDescriptor, Style } from "@dicebear/core";

export const PNG_SIZES = [16, 32, 64, 128, 256, 512, 1024, 2048];

// koh's own two, then CC0 styles only: CC BY ones would need visible credit.
const LOADERS = {
  "koh-face": () => import("./styles/koh-face.json"),
  "koh-tool": () => import("./styles/koh-tool.json"),
  // DiceBear's CC0 "Gaze" artwork.
  "koh-ai": () => import("@dicebear/styles/gaze.json"),
  lorelei: () => import("@dicebear/styles/lorelei.json"),
  "open-peeps": () => import("@dicebear/styles/open-peeps.json"),
  notionists: () => import("@dicebear/styles/notionists.json"),
  critters: () => import("@dicebear/styles/critters.json"),
  thumbs: () => import("@dicebear/styles/thumbs.json"),
};

export type StyleId = keyof typeof LOADERS;
export const STYLE_IDS = Object.keys(LOADERS) as StyleId[];
export const isStyle = (id: string): id is StyleId => Object.hasOwn(LOADERS, id);

export type Picks = Record<string, string>;
export type Loaded = Awaited<ReturnType<typeof loadStyle>>;

export async function loadStyle(id: StyleId) {
  const def = (await LOADERS[id]()).default as unknown as ConstructorParameters<typeof Style>[0] & {
    colors?: Record<string, { values: string[] }>;
    components?: Record<string, { probability?: number }>;
  };
  const style = new Style(def);
  const fields = Object.entries(new OptionsDescriptor(style).toJSON());
  const parts = fields.flatMap(([key, f]) => (key.endsWith("Variant") && f.type === "enum" ? [{ key: key.slice(0, -7), variants: f.values, optional: (def.components?.[key.slice(0, -7)]?.probability ?? 100) < 100 }] : []));
  const colors = Object.entries(def.colors ?? {}).map(([name, c]) => ({ key: `${name}Color`, palette: c.values }));
  return { style, parts, colors: [...colors, { key: "backgroundColor", palette: ["#b6e3f4", "#c0aede", "#d1d4f9", "#ffd5dc", "#ffdfbf", "#ffffff"] }] };
}

// Picks are `<part>=<variant|none>` and `<name>Color=<rrggbb>`; anything else is rejected.
export function checkPicks(s: Loaded, picks: Picks): string | null {
  for (const [k, v] of Object.entries(picks)) {
    if (k === "seed") {
      if (v.length > 64) return "seed is longer than 64 characters";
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

// koh's colours only show on their solid paint, so picking a colour picks that paint too.
const PAINT: Record<string, [part: string, variant: string]> = { skinColor: ["skin", "solid"], hairColor: ["hairFill", "solid"], accentColor: ["fill", "accent"] };

export function withPaint(s: Loaded, picks: Picks): Picks {
  const out = { ...picks };
  for (const [color, [part, variant]] of Object.entries(PAINT)) if (color in out && !(part in out) && s.parts.some((p) => p.key === part)) out[part] = variant;
  return out;
}

// SVGs inlined on one page share ids, so each drawing gets its own.
function ownIds(svg: string): string {
  let h = 2166136261;
  for (let i = 0; i < svg.length; i++) h = Math.imul(h ^ svg.charCodeAt(i), 16777619);
  const tag = (h >>> 0).toString(36);
  return svg.replace(/(\sid="|url\(#|href="#)([\w-]+)/g, `$1$2-${tag}`);
}

function avatar(s: Loaded, picks: Picks) {
  const options: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(withPaint(s, picks))) {
    if (s.parts.some((p) => p.key === k)) {
      const off = v === "none" && s.parts.some((p) => p.key === k && p.optional);
      options[`${k}Probability`] = off ? 0 : 100;
      if (!off) options[`${k}Variant`] = v;
    } else if (k === "seed") options.seed = v;
    // Anything this style lacks is left out: the renderer throws on unknown options.
    else if (s.colors.some((c) => c.key === k)) options[k] = `#${v}`;
  }
  return new Avatar(s.style, options);
}

export const draw = (s: Loaded, picks: Picks): string => ownIds(avatar(s, picks).toString());

// What each part actually shows, including the choices the seed made.
export function resolved(s: Loaded, picks: Picks): Picks {
  const out = avatar(s, picks).toJSON().options as Record<string, unknown>;
  return Object.fromEntries(s.parts.map((p) => [p.key, String(out[`${p.key}Variant`] ?? "none")]));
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
      ...s.parts.map((p) => [p.key, { type: "string", enum: p.optional ? ["none", ...p.variants] : p.variants }]),
      ...s.colors.map((c) => [c.key, { type: "string", pattern: "^[0-9a-fA-F]{6}$" }]),
    ]),
  };
}
