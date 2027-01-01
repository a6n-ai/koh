// The one face a page is about: its name, its background colour and its picture.
import { draw, type Loaded, type Picks } from "./avatar";

export const NAMES = ["ana", "ravi", "milo", "zara", "noor", "felix", "ines", "kofi"];
export const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)];
export const groundOf = (folk: Loaded | undefined, seed: string) => {
  const grounds = folk?.colors.find((c) => c.key === "backgroundColor")?.palette;
  return grounds?.[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % grounds.length];
};
// Extra room above the head, so a moving face is not cut flat at the top.
const roomy = (svg: string) => svg.replace(/viewBox="0 0 (\d+) (\d+)"/, (_, w, h) => `viewBox="0 ${-h * 0.06} ${w} ${h * 1.06}"`);
export const portrait = (folk: Loaded, picks: Picks) => `data:image/svg+xml,${encodeURIComponent(roomy(draw(folk, picks)))}`;
