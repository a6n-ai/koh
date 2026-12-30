import { EXPRESSIONS, withExpression } from "./expressions";
import { offered } from "./parts";
import { OCCASION_NAMES, withOccasion } from "./occasions";
import { sheetSvg, SHEET_MAX } from "./sheet";
import { ART_VERSION, type AvatarState, type Family, BGS, PNG_SIZES, decode, encode, isHex, schema, shuffle, svgOf, takesColor } from "./avatar";

export type Json = Record<string, unknown>;
export type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };

const FAMILIES = Object.keys(schema) as Family[];
const familyProp = { type: "string", enum: FAMILIES, description: "human = face, ai = AI assistant, tool = tool or object" };

// Every category of every family, so an agent sees all variables and their values without calling list_parts first.
// A key used by several families (eyes, mouth, accent, extra) lists the union of values and says which family has which.
const optionProps = Object.fromEntries(
  [...new Set(FAMILIES.flatMap((f) => Object.keys(schema[f])))].map((key) => {
    const owners = FAMILIES.filter((f) => schema[f][key]);
    return [
      key,
      owners.some((f) => takesColor(f, key))
        ? {
            anyOf: [{ type: "string", enum: [...new Set(owners.flatMap((f) => offered(f, key, schema[f][key])))] }, { type: "string", pattern: "^#[0-9a-f]{6}$" }],
            description: `${owners.join(" / ")}: ${key}. Any #rrggbb colour works for ${owners.filter((f) => takesColor(f, key)).join(" and ")}.`,
          }
        : {
            type: "string",
            enum: [...new Set(owners.flatMap((f) => offered(f, key, schema[f][key])))],
            description: `${owners.join(" / ")}: ${key}`,
          },
    ];
  }),
);

export const INSTRUCTIONS =
  "koh makes avatars (Personas by a6n). Three families: human (a face), ai (a shape with two eyes; occasions do not change it) and tool (an object with a face). " +
  "Call list_parts to see every category and value, then create_avatar with only the options you want; every other category is picked at random (pass seed to repeat one, or none to leave a category empty). " +
  "Each result has `code` (share code), `url` (editor link), `imageUrl` (SVG), `kitUrl` (a zip with the SVG and every PNG size) and `pngUrl` (PNG), at one of the sizes " + PNG_SIZES.join("/") + ". Pass format \"png\" to get the picture itself back as an image (up to 512 px). " +
  "Colour categories (skin, hairFill, ai fill, tool accent) and the background also take any #rrggbb. edit_avatar changes a few options on an existing code; `occasion` (christmas, birthday, new-year, valentines, graduation) dresses an avatar for it and `expression` (happy, wink, surprised and more) sets a mood and avatar_expressions shows one avatar in many; avatar_variants makes up to 12 at once; team_sheet puts up to 12 on one sheet; random_avatar with a seed is repeatable. " +
  "Limit: 60 requests a minute per IP.";

const bgProp = {
  anyOf: [{ type: "string", enum: BGS }, { type: "string", pattern: "^#[0-9a-f]{6}$" }],
  description: "background: transparent, a preset colour, grad0 to grad7 (gradients) or any #rrggbb. Default transparent",
};

const formatProp = { type: "string", enum: ["png"], description: "png: also return the avatar as an inline PNG image (at most 512 px; use pngUrl for larger)" };

const expressionProp = { type: "string", enum: EXPRESSIONS, description: "a mood that sets eyes, mouth and (on a face) brows; options you pass explicitly win over it" };

const occasionProp = { type: "string", enum: OCCASION_NAMES, description: "dress the avatar for an occasion (christmas adds a Santa hat and beard, an elf hat, reindeer antlers, snow or holly); options you pass explicitly win over it" };

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export const TOOLS = [
  {
    name: "list_parts",
    title: "List avatar parts",
    annotations: READ_ONLY,
    description: "List the categories and option values you can use for a family of avatar.",
    inputSchema: { type: "object", properties: { family: familyProp }, required: ["family"] },
  },
  {
    name: "create_avatar",
    title: "Create an avatar",
    annotations: READ_ONLY,
    description:
      "Build an avatar. Pass only the options you want; every other category is picked at random (a face always gets eyes, nose and mouth, an AI avatar always gets eyes, nose and mouth, a tool avatar eyes and mouth), so repeated calls give different avatars. Pass `seed` to repeat one, or \"none\" to leave a category empty. Returns a share code, an editor link and the SVG. Use list_parts to see valid values.",
    inputSchema: {
      type: "object",
      properties: {
        family: familyProp,
        options: { type: "object", properties: optionProps, additionalProperties: false, description: "category -> option value; a value must belong to that family's list (list_parts shows it)" },
        seed: { type: "string", description: "fills the categories you leave out; the same seed and options give the same avatar. Default: a new random one each call" },
        expression: expressionProp,
        occasion: occasionProp,
        background: bgProp,
        size: { type: "integer", enum: PNG_SIZES, description: "SVG and PNG width and height in pixels, default 512" },
        format: formatProp,
      },
      required: ["family"],
    },
  },
  {
    name: "edit_avatar",
    title: "Edit an avatar",
    annotations: READ_ONLY,
    description: "Change a few options on an existing avatar and keep everything else. Pass the share code and only what should change; \"none\" clears a category.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "share code of the avatar to change" },
        options: { type: "object", properties: optionProps, additionalProperties: false, description: "category -> new value" },
        expression: expressionProp,
        occasion: occasionProp,
        background: bgProp,
        size: { type: "integer", enum: PNG_SIZES, description: "SVG and PNG width and height in pixels, default 512" },
        format: formatProp,
      },
      required: ["code"],
    },
  },
  {
    name: "avatar_variants",
    title: "Make several avatars",
    annotations: READ_ONLY,
    description: "Make 2 to 12 different avatars at once, for a team page or to choose from. Options you pass apply to all of them (for example one brand colour); everything else varies. Returns codes and links without the SVG.",
    inputSchema: {
      type: "object",
      properties: {
        family: familyProp,
        count: { type: "integer", minimum: 2, maximum: 12, description: "how many, default 6" },
        options: { type: "object", properties: optionProps, additionalProperties: false, description: "category -> value shared by every avatar" },
        occasion: occasionProp,
        background: bgProp,
        seed: { type: "string", description: "repeat the same set; default a new random set" },
      },
      required: ["family"],
    },
  },
  {
    name: "avatar_expressions",
    title: "Expressions of an avatar",
    annotations: READ_ONLY,
    description: "Show one avatar in several moods (" + EXPRESSIONS.join(", ") + "): same look, different eyes, mouth and brows. Returns a share code per mood and a sheet of them all.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "share code of the avatar" },
        expressions: { type: "array", items: { type: "string", enum: EXPRESSIONS }, minItems: 1, maxItems: EXPRESSIONS.length, uniqueItems: true, description: "which moods, default all" },
        format: formatProp,
      },
      required: ["code"],
    },
  },
  {
    name: "team_sheet",
    title: "Team sheet",
    annotations: READ_ONLY,
    description:
      "Put 2 to 12 avatars on one sheet, for a \"meet the team\" row. Either pass `codes` (share codes you already have) or `family` and `count` to make a set (options apply to all, the rest varies, `seed` repeats it). Returns the codes, a sheet link (PNG) and the sheet as SVG. The sheet has no names: place them yourself.",
    inputSchema: {
      type: "object",
      properties: {
        codes: { type: "array", items: { type: "string" }, minItems: 1, maxItems: SHEET_MAX, description: "share codes to put on the sheet, in order" },
        family: familyProp,
        count: { type: "integer", minimum: 2, maximum: SHEET_MAX, description: "how many to make when no codes are given, default 6" },
        options: { type: "object", properties: optionProps, additionalProperties: false, description: "category -> value shared by every new avatar" },
        occasion: occasionProp,
        background: bgProp,
        seed: { type: "string", description: "repeat the same set; default a new random set" },
        cols: { type: "integer", minimum: 1, maximum: 6, description: "columns, default 4 (or fewer for a small set)" },
        format: formatProp,
      },
    },
  },
  {
    name: "random_avatar",
    title: "Random avatar",
    annotations: READ_ONLY,
    description: "Make a random avatar. The same seed gives the same avatar.",
    inputSchema: { type: "object", properties: { family: familyProp, seed: { type: "string" }, occasion: occasionProp, size: { type: "integer", enum: PNG_SIZES }, format: formatProp }, required: ["family"] },
  },
  {
    name: "decode_avatar",
    title: "Read a share code",
    annotations: READ_ONLY,
    description: "Read a share code (the ?face= value) and return its options and SVG.",
    inputSchema: { type: "object", properties: { code: { type: "string" }, size: { type: "integer", enum: PNG_SIZES }, format: formatProp }, required: ["code"] },
  },
];

class ToolError extends Error {}

function family(args: Json): Family {
  const f = args.family;
  if (typeof f !== "string" || !FAMILIES.includes(f as Family)) throw new ToolError(`family must be one of ${FAMILIES.join(", ")}`);
  return f as Family;
}

function result(f: Family, state: AvatarState, bg: string, origin: string, size = 512) {
  const code = encode(f, state, bg);
  const svg = svgOf(f, state, bg).replace('width="512" height="512"', `width="${size}" height="${size}"`);
  return { family: f, code, url: `${origin}/create?face=${code}`, imageUrl: `${origin}/a/${code}?size=${size}&v=${ART_VERSION}`, pngUrl: `${origin}/a/${code}.png?size=${size}&v=${ART_VERSION}`, kitUrl: `${origin}/kit/${code}.zip`, animatedUrl: `${origin}/a/${code}.svg?size=${size}&animate=1&v=${ART_VERSION}`, options: state[f], svg };
}

const seedOf = (args: Json) => (typeof args.seed === "string" && args.seed ? args.seed : Math.random().toString(36).slice(2, 9));
function apply(f: Family, state: AvatarState, options: unknown) {
  for (const [k, v] of Object.entries((options ?? {}) as Record<string, unknown>)) {
    if (!schema[f][k]) throw new ToolError(`unknown category "${k}" for ${f}; use one of ${Object.keys(schema[f]).join(", ")}`);
    if (typeof v !== "string" || !(schema[f][k].includes(v) || (takesColor(f, k) && isHex(v)))) throw new ToolError(`"${String(v)}" is not valid for ${k}; use one of ${schema[f][k].join(", ")} (or any #rrggbb for colour categories)`);
    state[f][k] = v;
  }
}
function backgroundOf(v: unknown, fallback: string) {
  if (v === undefined) return fallback;
  if (typeof v !== "string" || !(BGS.includes(v) || isHex(v))) throw new ToolError(`background must be one of ${BGS.join(", ")} or any #rrggbb`);
  return v;
}
export function sizeOf(args: Json) {
  const n = args.size === undefined ? 512 : Number(args.size);
  if (!PNG_SIZES.includes(n)) throw new ToolError(`size must be one of ${PNG_SIZES.join(", ")}`);
  return n;
}

function expressionOf(v: unknown) {
  if (v === undefined) return undefined;
  if (typeof v !== "string" || !EXPRESSIONS.includes(v)) throw new ToolError(`expression must be one of ${EXPRESSIONS.join(", ")}`);
  return v;
}

function occasionOf(v: unknown) {
  if (v === undefined) return undefined;
  if (typeof v !== "string" || !OCCASION_NAMES.includes(v)) throw new ToolError(`occasion must be one of ${OCCASION_NAMES.join(", ")}`);
  return v;
}

function run(name: string, args: Json, origin: string): unknown {
  if (name === "list_parts") {
    const f = family(args);
    return { family: f, categories: schema[f] };
  }
  if (name === "create_avatar") {
    const f = family(args);
    const seed = seedOf(args);
    const ex = expressionOf(args.expression);
    const oc = occasionOf(args.occasion);
    const shuffled = shuffle(`${seed}-${f}`);
    const base = oc ? withOccasion(f, shuffled, oc, seed) : shuffled;
    const state = ex ? withExpression(f, base, ex) : base;
    apply(f, state, args.options);
    return { seed, ...result(f, state, backgroundOf(args.background, "transparent"), origin, sizeOf(args)) };
  }
  if (name === "edit_avatar") {
    const d = decode(typeof args.code === "string" ? args.code : undefined);
    if (!d) throw new ToolError("not a valid share code");
    const ex = expressionOf(args.expression);
    const oc = occasionOf(args.occasion);
    const dressed = oc ? withOccasion(d.family, d.state, oc, String(args.code)) : d.state;
    const state = ex ? withExpression(d.family, dressed, ex) : dressed;
    apply(d.family, state, args.options);
    return result(d.family, state, backgroundOf(args.background, d.bg), origin, sizeOf(args));
  }
  if (name === "avatar_variants") {
    const f = family(args);
    const count = args.count === undefined ? 6 : Number(args.count);
    if (!Number.isInteger(count) || count < 2 || count > 12) throw new ToolError("count must be a whole number from 2 to 12");
    const seed = seedOf(args);
    const bg = backgroundOf(args.background, "transparent");
    const oc = occasionOf(args.occasion);
    const avatars = Array.from({ length: count }, (_, i) => {
      const state = oc ? withOccasion(f, shuffle(`${seed}-${f}-${i}`), oc, `${seed}-${i}`) : shuffle(`${seed}-${f}-${i}`);
      apply(f, state, args.options);
      const { svg: _svg, ...rest } = result(f, state, bg, origin);
      return rest;
    });
    return { seed, family: f, avatars };
  }
  if (name === "avatar_expressions") {
    const d = decode(typeof args.code === "string" ? args.code : undefined);
    if (!d) throw new ToolError("not a valid share code");
    const asked = args.expressions === undefined ? EXPRESSIONS : Array.isArray(args.expressions) && args.expressions.length <= 50 ? args.expressions.map(expressionOf) : null;
    if (!asked || !asked.length) throw new ToolError(`expressions must list some of ${EXPRESSIONS.join(", ")}`);
    const moods = [...new Set(asked as string[])];
    if (moods.length > EXPRESSIONS.length) throw new ToolError(`at most ${EXPRESSIONS.length} expressions`);
    const states = moods.map((m) => withExpression(d.family, d.state, m));
    const codes = states.map((st) => encode(d.family, st, d.bg));
    const cols = Math.min(moods.length, 5);
    return {
      family: d.family,
      expressions: moods.map((m, i) => ({ expression: m, code: codes[i], url: `${origin}/create?face=${codes[i]}`, imageUrl: `${origin}/a/${codes[i]}.png?size=512&v=${ART_VERSION}` })),
      sheetUrl: `${origin}/sheet/${codes.join(",")}.png?cols=${cols}`,
      svg: sheetSvg(states.map((st) => svgOf(d.family, st, d.bg)), cols),
    };
  }
  if (name === "team_sheet") {
    let seed: string | undefined;
    let items: { f: Family; state: AvatarState; bg: string }[];
    if (args.codes !== undefined) {
      if (!Array.isArray(args.codes) || args.codes.length < 1 || args.codes.length > SHEET_MAX) throw new ToolError(`codes must be 1 to ${SHEET_MAX} share codes`);
      items = args.codes.map((c) => {
        const d = decode(typeof c === "string" ? c : undefined);
        if (!d) throw new ToolError(`"${String(c)}" is not a valid share code`);
        return { f: d.family, state: d.state, bg: d.bg };
      });
    } else {
      const f = family(args);
      const count = args.count === undefined ? 6 : Number(args.count);
      if (!Number.isInteger(count) || count < 2 || count > SHEET_MAX) throw new ToolError(`count must be a whole number from 2 to ${SHEET_MAX}`);
      seed = seedOf(args);
      const bg = backgroundOf(args.background, "transparent");
      const oc = occasionOf(args.occasion);
      items = Array.from({ length: count }, (_, i) => {
        const state = oc ? withOccasion(f, shuffle(`${seed}-${f}-${i}`), oc, `${seed}-${i}`) : shuffle(`${seed}-${f}-${i}`);
        apply(f, state, args.options);
        return { f, state, bg };
      });
    }
    const colsArg = args.cols === undefined ? Math.min(items.length, 4) : Number(args.cols);
    if (!Number.isInteger(colsArg) || colsArg < 1 || colsArg > 6) throw new ToolError("cols must be a whole number from 1 to 6");
    const codes = items.map((i) => encode(i.f, i.state, i.bg));
    const svg = sheetSvg(items.map((i) => svgOf(i.f, i.state, i.bg)), colsArg);
    return { seed, cols: colsArg, codes, sheetUrl: `${origin}/sheet/${codes.join(",")}.png?cols=${colsArg}`, sheetSvgUrl: `${origin}/sheet/${codes.join(",")}.svg?cols=${colsArg}`, avatars: codes.map((code) => ({ code, url: `${origin}/create?face=${code}` })), svg };
  }
  if (name === "random_avatar") {
    const f = family(args);
    const seed = typeof args.seed === "string" && args.seed ? args.seed : Math.random().toString(36).slice(2, 9);
    const oc = occasionOf(args.occasion);
    return { seed, ...result(f, oc ? withOccasion(f, shuffle(seed), oc, seed) : shuffle(seed), "transparent", origin, sizeOf(args)) };
  }
  if (name === "decode_avatar") {
    const d = decode(typeof args.code === "string" ? args.code : undefined);
    if (!d) throw new ToolError("not a valid share code");
    return result(d.family, d.state, d.bg, origin, sizeOf(args));
  }
  throw new ToolError(`unknown tool ${name}`);
}

export function handleMcp(msg: Rpc, origin: string): Json | null {
  const id = msg.id ?? null;
  const ok = (r: unknown) => ({ jsonrpc: "2.0", id, result: r });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case "initialize":
      return ok({ protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "koh", title: "koh: Personas by a6n", version: "0.1.0" }, instructions: INSTRUCTIONS });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const p = msg.params ?? {};
      try {
        const out = run(String(p.name), (p.arguments ?? {}) as Json, origin);
        return ok({ content: [{ type: "text", text: JSON.stringify(out) }] });
      } catch (e) {
        if (e instanceof ToolError) return ok({ isError: true, content: [{ type: "text", text: e.message }] });
        throw e;
      }
    }
    default:
      return fail(-32601, `method not found: ${msg.method}`);
  }
}
