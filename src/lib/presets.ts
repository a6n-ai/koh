import type { Loaded, Picks, StyleId } from "./avatar";

export type Preset = { name: string; picks: Picks };
const look = (name: string, picks: Picks): Preset => ({ name, picks });

// A preset is applied over the current seed, so the same person tries on each look.
const CURATED: Partial<Record<StyleId, Preset[]>> = {
  "folk": [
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
  "blob": [
    look("Happy", { eyes: "arcs", mouth: "beam" }),
    look("Laugh", { eyes: "squint", mouth: "laugh" }),
    look("Wink", { eyes: "wink", mouth: "smirk" }),
    look("Calm", { eyes: "calm", mouth: "content" }),
    look("Asleep", { eyes: "asleep", mouth: "flat" }),
    look("Surprised", { eyes: "wide", mouth: "oh" }),
    look("Worried", { eyes: "worried", mouth: "wavy" }),
    look("Cat", { eyes: "dots", mouth: "cat" }),
    look("Sunshine", { shape: "circle", bodyColor: "ffd633", backgroundColor: "fdeab5", inkColor: "231a36" }),
    look("Ocean", { shape: "drop", bodyColor: "5fa4f7", backgroundColor: "cfe2fd", inkColor: "231a36" }),
    look("Meadow", { shape: "blossom", bodyColor: "8fca5c", backgroundColor: "d3efcf", inkColor: "231a36" }),
    look("Berry", { shape: "cookie", bodyColor: "f488b4", backgroundColor: "fdd3e1", inkColor: "231a36" }),
  ],
  "orb": [
    look("Happy", { eyes: "happy" }),
    look("Grin", { eyes: "grin" }),
    look("Curious", { eyes: "big" }),
    look("Squint", { eyes: "squint" }),
    look("Shine", { eyes: "shine" }),
    look("Beans", { eyes: "beans" }),
    look("Aqua", { shape: "circle", bodyColor: "52dcd8" }),
    look("Leaf", { shape: "egg", bodyColor: "9bd78d" }),
    look("Sky", { shape: "square", bodyColor: "9cc8fb" }),
    look("Lilac", { shape: "hexagon", bodyColor: "d8b1fb" }),
    look("Rose", { shape: "pill", bodyColor: "fbabaf" }),
    look("Peach", { shape: "triangle", bodyColor: "fbb271" }),
  ],
  "mood": [
    look("Happy", { eyes: "happy", mouth: "bigSmile" }),
    look("Laugh", { eyes: "closed", mouth: "laugh" }),
    look("Wink", { eyes: "wink", mouth: "tongue" }),
    look("Calm", { eyes: "calm", mouth: "smile" }),
    look("Sleepy", { eyes: "sleepy", mouth: "line" }),
    look("Surprised", { eyes: "bigPupils", mouth: "gasp" }),
    look("Grumpy", { eyes: "angry", mouth: "frown" }),
    look("Sparkle", { eyes: "sparkle", mouth: "grin" }),
    look("Cat", { eyes: "pupils", mouth: "cat" }),
    look("Cool", { eyes: "squint", mouth: "smirk" }),
    look("Silly", { eyes: "uneven", mouth: "wavy" }),
    look("Cheery", { eyes: "lookUp", mouth: "teeth", cheeks: "blush" }),
  ],
  "kit": [
    ["Aqua", "9edfdc"], ["Sand", "edcba1"], ["Coral", "fac1bc"], ["Lilac", "cecbfb"], ["Sky", "aad8f9"], ["Plum", "e0c5f1"],
    ["Mint", "a7e0c9"], ["Moss", "cbd8a7"], ["Straw", "ded2a0"], ["Peach", "f6c5ac"], ["Blue", "bbd1fe"], ["Rose", "f7bfcf"],
  ].map(([name, backgroundColor]) => look(name, { backgroundColor })),
};

export function presets(id: StyleId, s: Loaded): Preset[] {
  const curated = CURATED[id];
  if (curated) return curated;
  // Other styles step through their own palettes.
  return Array.from({ length: 12 }, (_, i) =>
    look(`Look ${i + 1}`, Object.fromEntries(s.colors.filter((c) => c.palette.length > 1).map((c, n) => [c.key, c.palette[(i + (n ? Math.floor(i / 6) + n : 0)) % c.palette.length].slice(1)]))),
  );
}
