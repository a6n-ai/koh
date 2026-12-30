import { type AvatarState, type Family } from "./avatar";
import { pick, rng } from "./parts";

type Look = Record<string, string>;

// Each occasion lists a few looks per family; one is picked by seed. Every look only sets categories that exist for that family.
const OCCASIONS: Record<string, Record<Family, Look[]>> = {
  christmas: {
    human: [{ accessory: "santaHat", mouth: "santaBeard" }, { accessory: "elfHat" }, { accessory: "antlers", nose: "rudolph" }, { accessory: "snowflakes" }, { accessory: "holly" }],
    ai: [{ top: "santaHat" }, { top: "antlers" }, { extra: "snow" }, { extra: "holly" }],
    tool: [{ extra: "snow" }, { extra: "holly" }],
  },
  birthday: {
    human: [{ accessory: "partyHat" }, { accessory: "confetti" }, { accessory: "candle" }],
    ai: [{ top: "crown" }, { extra: "sparks" }],
    tool: [{ extra: "sparkle" }],
  },
  "new-year": {
    human: [{ accessory: "stars" }, { accessory: "confetti" }, { accessory: "partyHat" }],
    ai: [{ extra: "sparks" }],
    tool: [{ extra: "sparkle" }],
  },
  valentines: {
    human: [{ accessory: "hearts" }, { eyewear: "heart" }, { accessory: "bow" }],
    ai: [{ extra: "hearts" }],
    tool: [{ extra: "hearts" }],
  },
  graduation: {
    human: [{ accessory: "gradCap" }],
    ai: [{ top: "crown" }],
    tool: [{ extra: "sparkle" }],
  },
};

export const OCCASION_NAMES = Object.keys(OCCASIONS);

// Dresses an avatar for an occasion. Like an expression it is a preset, not a stored category, so share codes do not change.
// Parts from any occasion are cleared first, so switching from christmas to birthday does not leave a Santa beard behind.
export function withOccasion(f: Family, state: AvatarState, name: string, seed: string): AvatarState {
  const next = { ...state[f] };
  for (const looks of Object.values(OCCASIONS)) {
    for (const look of looks[f]) for (const [k, v] of Object.entries(look)) if (next[k] === v) next[k] = "none";
  }
  const look = pick(rng(`${seed}-${name}`), OCCASIONS[name][f]);
  return { ...state, [f]: { ...next, ...look } };
}
