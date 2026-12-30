// Renders a DiceBear style definition (https://github.com/dicebear/schema). The one shipped here, "Gaze", is CC0 1.0.
import { isDark, isHex } from "./color";
import definition from "./styles/gaze.json";

type El = { type: string; name: string; attributes?: Record<string, unknown>; children?: El[] };
type Components = Record<string, { variants: Record<string, { elements: El[] }> }>;

const components = definition.components as unknown as Components;
export const GAZE_SHAPES = Object.keys(components.shape.variants);
export const GAZE_EYES = Object.keys(components.eyes.variants);
export const GAZE_SPACING = Object.keys(components.spacing.variants);
export const GAZE_COLOURS: string[] = definition.colors.body.values;

// The definition draws on a 100 x 100 canvas; this places it on koh's 512 canvas.
const SCALE = 5.6;
export const GAZE_EYE_Y = 285;

export function gazeSvg(pick: { shape: string; eyes: string; spacing: string }, body: string, wrapEyes = (eyes: string) => eyes) {
  const ink = isHex(body) && isDark(body) ? "#ffffff" : "#0f172a";
  const colours: Record<string, string> = { body, ink, glint: ink === "#ffffff" ? "#0f172a" : "#ffffff" };
  const draw = (el: El): string => {
    const attrs = Object.entries(el.attributes ?? {})
      .map(([k, v]) => ` ${k}="${typeof v === "object" ? colours[(v as { name: string }).name] : v}"`)
      .join("");
    if (el.type === "component") {
      const variant = components[el.name].variants[pick[el.name as keyof typeof pick]];
      const inner = variant.elements.map(draw).join("");
      const out = attrs ? `<g${attrs}>${inner}</g>` : inner;
      return el.name === "eyes" ? wrapEyes(out) : out;
    }
    return `<${el.name}${attrs}>${(el.children ?? []).map(draw).join("")}</${el.name}>`;
  };
  return `<g transform="translate(256 ${GAZE_EYE_Y}) scale(${SCALE}) translate(-50 -50)">${(definition.canvas.elements as unknown as El[]).map(draw).join("")}</g>`;
}
