import { type AvatarState, type Family, defaultState, encode, schema, shuffle } from "./avatar";
import { offered } from "./parts";
import { DEFAULT_HUMAN } from "./human";

type Part = Record<string, string>;

// The editor starts blank; the sample wall wants finished faces, so every part is filled in here.
const LOOK: Part = { skin: "halftone", ears: "classic", eyes: "drop", brows: "arched", nose: "tall", mouth: "slant" };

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
// Most of the wall looks straight ahead; the rest tilt or turn, like a page of drawn portraits.
const POSES = ["none", "tiltRight", "turnLeft", "none", "tiltLeft", "turnRight", "leanRight", "none", "leanLeft"];

export function sampleStates(n: number): AvatarState[] {
  return Array.from({ length: n }, (_, i) => {
    const base = FACES[i % FACES.length];
    const lap = Math.floor(i / FACES.length);
    const state = defaultState();
    const real = (k: string) => offered("human", k, schema.human[k]).filter((v) => v !== "none");
    const ears = real("ears");
    const noses = real("nose");
    state.human = { ...DEFAULT_HUMAN, ...LOOK, ears: ears[i % ears.length], nose: noses[(i * 3) % noses.length], ...base };
    state.human.pose = POSES[(i * 5 + lap) % POSES.length];
    if (lap) {
      if (!base.skin) state.human.skin = SKINS[(i + lap) % 3];
      if (base.hairFill !== "white") state.human.hairFill = lap === 1 ? "grey" : "white";
    }
    return state;
  });
}

export const sampleCode = (s: AvatarState, family: Family = "human") => encode(family, s, "transparent");

// Every cell keeps an avatar kind, so a gap can fill in later without changing the layout around it.
export type Cell = { kind: "face" | "ai" | "tool"; i: number; empty: boolean };

export const GAP = 0.17;
// 11 columns x 6 rows like the Notion wall: mostly faces, with AI and tool avatars mixed in. The seed places the gaps too.
export function wall(cols = 11, rows = 6, seed = "koh"): Cell[] {
  let r = [...seed].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % 2147483646 + 1;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const n = { face: 0, ai: 0, tool: 0 };
  return Array.from({ length: cols * rows }, () => {
    const empty = rnd() < GAP;
    const x = rnd();
    const kind = x < 0.11 ? "tool" : x < 0.22 ? "ai" : "face";
    return { kind, i: n[kind]++, empty } as Cell;
  });
}

export const mascotStates = (family: "ai" | "tool", n: number): AvatarState[] =>
  Array.from({ length: n }, (_, i) => shuffle(`${family}-${i}`));

// A fresh avatar per visit: the same engine the editor shuffles with, seeded from the page load.
export function randomState(seed: string, kind: "face" | "ai" | "tool", i: number): AvatarState {
  const s = shuffle(`${seed}-${kind}-${i}`);
  if (kind === "face" && i % 3) s.human.accessory = "none";
  return s;
}
