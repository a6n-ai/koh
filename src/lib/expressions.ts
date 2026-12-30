import { type AvatarState, type Family } from "./avatar";

type Face = Record<string, string>;

// Each expression sets the eyes and mouth (and brows on a face) of one family; every other option stays as it was.
// "extra" adds a floating mark where the family has one.
const FACE = {
  happy: { eyes: "happy", mouth: "smile" },
  laugh: { eyes: "closed", mouth: "grin" },
  wink: { eyes: "wink", mouth: "smirk" },
  surprised: { eyes: "big", mouth: "o" },
  cool: { eyes: "lid", mouth: "smirk" },
  angry: { eyes: "slit", mouth: "flat" },
  sad: { eyes: "dot", mouth: "flat" },
  sleepy: { eyes: "closed", mouth: "o" },
  thinking: { eyes: "dot", mouth: "flat" },
  silly: { eyes: "big", mouth: "tongue" },
} satisfies Record<string, Face>;

const HUMAN: Record<keyof typeof FACE, Face> = {
  happy: { eyes: "happy", brows: "lifted", mouth: "openSmile" },
  laugh: { eyes: "closed", brows: "arched", mouth: "laugh" },
  wink: { eyes: "wink", brows: "arched", mouth: "smirk" },
  surprised: { eyes: "big", brows: "lifted", mouth: "o" },
  cool: { eyes: "lid", brows: "straight", mouth: "smirk" },
  angry: { eyes: "small", brows: "angry", mouth: "frown" },
  sad: { eyes: "drop", brows: "worried", mouth: "frown" },
  sleepy: { eyes: "sleepy", brows: "thin", mouth: "dot" },
  thinking: { eyes: "dot", brows: "short", mouth: "flat" },
  silly: { eyes: "big", brows: "lifted", mouth: "tongue" },
};

// An AI face is only a shape and eyes, so its expression is the eyes alone.
const AI: Record<keyof typeof FACE, Face> = {
  happy: { eyes: "shine" },
  laugh: { eyes: "happy" },
  wink: { eyes: "grin" },
  surprised: { eyes: "big" },
  cool: { eyes: "bars" },
  angry: { eyes: "squint" },
  sad: { eyes: "small" },
  sleepy: { eyes: "tall" },
  thinking: { eyes: "dots" },
  silly: { eyes: "wide" },
};

const EXTRA: Partial<Record<keyof typeof FACE, Partial<Record<Family, string>>>> = {
  thinking: { tool: "bubble" },
  sad: { tool: "sweat" },
  happy: { tool: "blush" },
};

export const EXPRESSIONS = Object.keys(FACE);

export function withExpression(f: Family, state: AvatarState, name: string): AvatarState {
  const e = name as keyof typeof FACE;
  const set = f === "human" ? HUMAN[e] : f === "ai" ? AI[e] : FACE[e];
  const extra = EXTRA[e]?.[f];
  return { ...state, [f]: { ...state[f], ...set, ...(extra ? { extra } : {}) } };
}
