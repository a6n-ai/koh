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
  "kit": [
    ["Indigo", "4f46e5"], ["Violet", "7c3aed"], ["Pink", "db2777"], ["Rose", "e11d48"], ["Orange", "ea580c"], ["Amber", "d97706"],
    ["Green", "16a34a"], ["Teal", "0d9488"], ["Sky", "0284c7"], ["Blue", "2563eb"], ["Slate", "475569"], ["Ink", "16121f"],
  ].map(([name, tileColor]) => look(name, { tileColor })),
};

export function presets(id: StyleId, s: Loaded): Preset[] {
  const curated = CURATED[id];
  if (curated) return curated;
  // Other styles step through their own palettes.
  return Array.from({ length: 12 }, (_, i) =>
    look(`Look ${i + 1}`, Object.fromEntries(s.colors.filter((c) => c.palette.length > 1).map((c, n) => [c.key, c.palette[(i + (n ? Math.floor(i / 6) + n : 0)) % c.palette.length].slice(1)]))),
  );
}
