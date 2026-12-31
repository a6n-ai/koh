import type { Loaded, Picks, StyleId } from "./dicebear";

export type Preset = { name: string; picks: Picks };
const look = (name: string, picks: Picks): Preset => ({ name, picks });

// A preset is applied over the current seed, so the same person tries on each look.
const CURATED: Partial<Record<StyleId, Preset[]>> = {
  "koh-face": [
    look("Ink", { skinColor: "ffffff", hairColor: "16121f", accessory: "none", backgroundColor: "ffffff" }),
    look("Halftone", { skin: "halftone", hairFill: "halftone", accessory: "none", backgroundColor: "ffffff" }),
    look("Warm", { skinColor: "f1c9a5", hairColor: "5a3a22", backgroundColor: "ffd5dc" }),
    look("Tan", { skinColor: "d9a273", hairColor: "16121f", backgroundColor: "b6e3f4" }),
    look("Deep", { skinColor: "8a5634", hairColor: "16121f", backgroundColor: "d1d4f9" }),
    look("Pop", { skinColor: "ffffff", hairColor: "ff7aa8", backgroundColor: "ffdfbf" }),
    look("Happy", { eyes: "happy", mouth: "openSmile", accessory: "none", backgroundColor: "ffdfbf" }),
    look("Cool", { eyewear: "sunglasses", mouth: "smirk", backgroundColor: "b6e3f4" }),
    look("Studious", { eyewear: "round", mouth: "smile", accessory: "none", backgroundColor: "c0aede" }),
    look("Sleepy", { eyewear: "none", eyes: "sleepy", mouth: "o", accessory: "zzz", backgroundColor: "d1d4f9" }),
    look("Party", { eyes: "happy", mouth: "grin", accessory: "partyHat", backgroundColor: "ffd5dc" }),
    look("Winter", { accessory: "santaHat", mouth: "smile", backgroundColor: "b6e3f4" }),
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
