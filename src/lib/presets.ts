import type { Loaded, Picks, StyleId } from "./avatar";

export type Preset = { name: string; picks: Picks };
const look = (name: string, picks: Picks): Preset => ({ name, picks });

// A preset is applied over the current seed, so the same person tries on each look.
const CURATED: Partial<Record<StyleId, Preset[]>> = {
  "koh-face": [
    look("Studio", { backgroundColor: "ffffff" }),
    look("Mint", { backgroundColor: "cef0e9", clothesColor: "219e6e" }),
    look("Sky", { backgroundColor: "e1e9fe", clothesColor: "2f67cd" }),
    look("Lilac", { backgroundColor: "ece6fb", clothesColor: "7e5bd2" }),
    look("Coral", { backgroundColor: "fde4dc", clothesColor: "e53a44" }),
    look("Sunny", { backgroundColor: "feeec5", clothesColor: "f6aa25" }),
    look("Happy", { eyes: "happy", mouth: "beam" }),
    look("Wink", { eyes: "wink", mouth: "smirk" }),
    look("Asleep", { eyes: "asleep", mouth: "content" }),
    look("Surprised", { eyes: "round", eyebrows: "raised", mouth: "oh" }),
    look("Smart", { glasses: "panto", clothes: "blazer", mouth: "smile" }),
    look("Cool", { glasses: "shades", clothes: "hoodie", mouth: "smirk" }),
  ],
  "koh-tool": [
    look("Classic", { accentColor: "f2b632", eyes: "dot", mouth: "smile", extra: "none", backgroundColor: "ffffff" }),
    look("Gradient", { fill: "grad0", eyes: "dot", mouth: "smile", blush: "none", extra: "none", backgroundColor: "ffffff" }),
    look("Happy", { accentColor: "ff7aa8", eyes: "happy", mouth: "grin", blush: "blush", backgroundColor: "ffd5dc" }),
    look("Wink", { accentColor: "59a5ff", eyes: "wink", mouth: "tongue", backgroundColor: "b6e3f4" }),
    look("Calm", { accentColor: "7ee081", eyes: "closed", mouth: "smile", extra: "none", backgroundColor: "d1d4f9" }),
    look("Surprised", { accentColor: "ff9a3c", eyes: "big", mouth: "o", backgroundColor: "ffdfbf" }),
    look("Sparkle", { accentColor: "b99cff", eyes: "happy", mouth: "smile", extra: "sparkle", backgroundColor: "c0aede" }),
    look("Plain", { eyes: "none", mouth: "none", blush: "none", extra: "none", backgroundColor: "ffffff" }),
  ],
};

export function presets(id: StyleId, s: Loaded): Preset[] {
  const curated = CURATED[id];
  if (curated) return curated;
  // Other styles step through their own palettes.
  return Array.from({ length: 12 }, (_, i) =>
    look(`Look ${i + 1}`, Object.fromEntries(s.colors.filter((c) => c.palette.length > 1).map((c, n) => [c.key, c.palette[(i + (n ? Math.floor(i / 6) + n : 0)) % c.palette.length].slice(1)]))),
  );
}
