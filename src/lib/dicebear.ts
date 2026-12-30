import { Avatar, OptionsDescriptor, Style } from "@dicebear/core";

// CC0 styles only: CC BY ones would need visible credit.
const LOADERS = {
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

export function draw(s: Loaded, picks: Picks): string {
  const options: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(picks)) {
    if (s.parts.some((p) => p.key === k)) {
      options[`${k}Probability`] = v === "none" ? 0 : 100;
      if (v !== "none") options[`${k}Variant`] = v;
    } else options[k] = k === "seed" ? v : `#${v}`;
  }
  return new Avatar(s.style, options).toString();
}
