import { type AvatarState, defaultState, encode } from "./avatar";
import { DEFAULT_HUMAN } from "./human";

type Part = Record<string, string>;

const FACES: Part[] = [
  { hair: "wavyShort", hairFill: "white", eyewear: "cat", mouth: "smile", accessory: "freckles", eyes: "drop" },
  { hair: "pixie", hairFill: "white", mouth: "moustache", skin: "light", eyes: "lid" },
  { hair: "roundBob", mouth: "smile", eyes: "happy" },
  { hair: "longWavy", hairFill: "white", eyes: "wink", mouth: "smile", skin: "light" },
  { hair: "longWavy", hairFill: "grey", accessory: "pencil", eyes: "wink", mouth: "smile", skin: "light" },
  { hair: "quiff", eyewear: "round", skin: "dense", mouth: "smile", eyes: "dot" },
  { hair: "longStraight", hairFill: "white", mouth: "tiny", skin: "light", eyes: "drop" },
  { hair: "spiky", hairFill: "white", eyewear: "wire", mouth: "o", skin: "light", eyes: "dot" },
  { hair: "cap", hairFill: "white", mouth: "smile", skin: "light", eyes: "lid" },
  { hair: "bluntLong", hairFill: "white", eyewear: "squareBold", skin: "dense", mouth: "smile", eyes: "dot" },
  { hair: "hood", hairFill: "grey", eyes: "closed", mouth: "none", skin: "dense", nose: "tall" },
  { hair: "bucket", hairFill: "white", eyewear: "round", mouth: "teeth", skin: "light", eyes: "dot" },
  { hair: "afroBig", eyewear: "square", mouth: "smile", eyes: "dot" },
  { hair: "longStraight", hairFill: "grey", mouth: "tiny", eyes: "wink", skin: "light" },
  { hair: "headphones", mouth: "smile", eyes: "drop" },
  { hair: "longStraight", eyes: "spiral", mouth: "tongue", accessory: "arrows", skin: "light" },
  { hair: "topknot", accessory: "flower", mouth: "smile", eyes: "drop" },
  { hair: "locs", hairFill: "white", eyewear: "catSolid", mouth: "tongue", skin: "light" },
  { hair: "longStraight", hairFill: "white", mouth: "smile", skin: "light", eyes: "dot" },
  { hair: "curlyTop", eyewear: "squareThin", mouth: "smile", eyes: "dot" },
  { hair: "dreads", eyes: "happy", mouth: "hatchBeard", skin: "dense" },
  { hair: "curlyLong", hairFill: "grey", eyes: "drop", mouth: "smileWide" },
  { hair: "bunLong", eyewear: "heart", mouth: "smile", eyes: "dot", skin: "light" },
  { hair: "sweepL", hairFill: "white", mouth: "slant", skin: "light", eyes: "lid" },
  { hair: "newsboy", hairFill: "grey", mouth: "smile", eyes: "dot", skin: "dense" },
  { hair: "shag", hairFill: "grey", eyewear: "aviator", mouth: "smirk", eyes: "dot" },
  { hair: "boxBraids", mouth: "smile", skin: "dense", eyes: "happy" },
  { hair: "coils", eyewear: "wayfarer", mouth: "grin", skin: "dense" },
];

const SKINS = ["halftone", "light", "dense"] as const;

export function sampleStates(n: number): AvatarState[] {
  return Array.from({ length: n }, (_, i) => {
    const base = FACES[i % FACES.length];
    const lap = Math.floor(i / FACES.length);
    const state = defaultState();
    state.human = { ...DEFAULT_HUMAN, skin: "halftone", ...base };
    if (lap) {
      if (!base.skin) state.human.skin = SKINS[(i + lap) % 3];
      if (base.hairFill !== "white") state.human.hairFill = lap === 1 ? "grey" : "white";
    }
    return state;
  });
}

export const sampleCode = (s: AvatarState) => encode("human", s, "transparent");

// 11 columns x 6 rows like the faces wall: a face, a tool icon, or an empty cell.
const TOOLS = ["book", "calendar", "wrench", "plane", "pencil", "hammer", "brush", "chart"] as const;
export type Cell = { kind: "face"; i: number } | { kind: "tool"; name: (typeof TOOLS)[number] } | { kind: "empty" };

export function wall(cols = 11, rows = 6): Cell[] {
  let r = 11;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  let face = 0, tool = 0;
  return Array.from({ length: cols * rows }, () => {
    const x = rnd();
    if (x < 0.12) return { kind: "tool", name: TOOLS[tool++ % TOOLS.length] } as Cell;
    if (x < 0.22) return { kind: "empty" } as Cell;
    return { kind: "face", i: face++ } as Cell;
  });
}

const ICON = (inner: string) => `<svg viewBox="0 0 100 100" fill="none">${inner}</svg>`;
export const TOOL_SVG: Record<(typeof TOOLS)[number], string> = {
  book: ICON('<path d="M50 30 C38 24 26 24 16 28 V72 C26 68 38 68 50 74Z" fill="#f2b632"/><path d="M50 30 C62 24 74 24 84 28 V72 C74 68 62 68 50 74Z" fill="#f2b632"/><path d="M50 30 V74" stroke="#fff" stroke-width="4"/>'),
  calendar: ICON('<rect x="20" y="26" width="60" height="52" rx="6" fill="#f2b632"/><rect x="28" y="42" width="44" height="28" fill="#fff"/><path d="M34 20 V32 M66 20 V32" stroke="#f2b632" stroke-width="7" stroke-linecap="round"/>'),
  wrench: ICON('<path d="M70 20 A18 18 0 0 0 54 44 L24 74 L30 80 L36 82 L66 52 A18 18 0 0 0 86 36 L74 44 L64 40 L62 28Z" fill="#e8553a"/>'),
  plane: ICON('<path d="M50 14 L58 40 L88 56 V64 L58 56 L56 76 L68 84 V90 L50 86 L32 90 V84 L44 76 L42 56 L12 64 V56 L42 40Z" fill="#f2b632"/>'),
  pencil: ICON('<path d="M72 18 L84 30 L36 78 L18 84 L22 66Z" fill="#e8553a"/><path d="M64 26 L76 38" stroke="#fff" stroke-width="4"/>'),
  hammer: ICON('<path d="M20 34 L48 18 L64 34 L52 46 L44 40 L62 82 L50 86 L34 46 L28 50Z" fill="#2f7fe8"/>'),
  brush: ICON('<path d="M74 16 L86 28 L52 62 L40 50Z" fill="#e8553a"/><path d="M40 54 L46 60 C46 72 36 80 22 80 C28 74 26 66 32 58Z" fill="#e8553a"/>'),
  chart: ICON('<circle cx="50" cy="50" r="30" stroke="#2f7fe8" stroke-width="18"/><path d="M50 20 V50 H80" stroke="#fff" stroke-width="8"/>'),
};
