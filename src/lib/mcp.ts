import { ART_VERSION, type AvatarState, type Family, BGS, PNG_SIZES, decode, encode, isHex, schema, shuffle, svgOf, takesColor } from "./avatar";

type Json = Record<string, unknown>;
type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };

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
            anyOf: [{ type: "string", enum: [...new Set(owners.flatMap((f) => schema[f][key]))] }, { type: "string", pattern: "^#[0-9a-f]{6}$" }],
            description: `${owners.join(" / ")}: ${key}. Any #rrggbb colour works for ${owners.filter((f) => takesColor(f, key)).join(" and ")}.`,
          }
        : {
            type: "string",
            enum: [...new Set(owners.flatMap((f) => schema[f][key]))],
            description: `${owners.join(" / ")}: ${key}`,
          },
    ];
  }),
);

export const INSTRUCTIONS =
  "koh makes avatars (Personas by a6n). Three families: human (a face), ai (a mascot) and tool (an object with a face). " +
  "Call list_parts to see every category and value, then create_avatar with only the options you want; every other category is picked at random (pass seed to repeat one, or "none" to leave a category empty). " +
  "Each result has `code` (share code), `url` (editor link) and `imageUrl` (SVG, one of the sizes " + PNG_SIZES.join("/") + "). " +
  "Colour categories (ai fill and accent, tool accent) also take any #rrggbb. random_avatar with a seed is repeatable. " +
  "Limit: 60 requests a minute per IP.";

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
      "Build an avatar. Pass only the options you want; every other category is picked at random (a face always gets eyes, nose and mouth, an AI or tool avatar always gets eyes and mouth), so repeated calls give different avatars. Pass `seed` to repeat one, or \"none\" to leave a category empty. Returns a share code, an editor link and the SVG. Use list_parts to see valid values.",
    inputSchema: {
      type: "object",
      properties: {
        family: familyProp,
        options: { type: "object", properties: optionProps, additionalProperties: false, description: "category -> option value; a value must belong to that family's list (list_parts shows it)" },
        seed: { type: "string", description: "fills the categories you leave out; the same seed and options give the same avatar. Default: a new random one each call" },
        background: { type: "string", enum: BGS, description: "background colour, default transparent" },
        size: { type: "integer", enum: PNG_SIZES, description: "SVG width and height in pixels, default 512" },
      },
      required: ["family"],
    },
  },
  {
    name: "random_avatar",
    title: "Random avatar",
    annotations: READ_ONLY,
    description: "Make a random avatar. The same seed gives the same avatar.",
    inputSchema: { type: "object", properties: { family: familyProp, seed: { type: "string" }, size: { type: "integer", enum: PNG_SIZES } }, required: ["family"] },
  },
  {
    name: "decode_avatar",
    title: "Read a share code",
    annotations: READ_ONLY,
    description: "Read a share code (the ?face= value) and return its options and SVG.",
    inputSchema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] },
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
  return { family: f, code, url: `${origin}/create?face=${code}`, imageUrl: `${origin}/a/${code}?size=${size}&v=${ART_VERSION}`, options: state[f], svg };
}

function sizeOf(args: Json) {
  const n = args.size === undefined ? 512 : Number(args.size);
  if (!PNG_SIZES.includes(n)) throw new ToolError(`size must be one of ${PNG_SIZES.join(", ")}`);
  return n;
}

function run(name: string, args: Json, origin: string): unknown {
  if (name === "list_parts") {
    const f = family(args);
    return { family: f, categories: schema[f] };
  }
  if (name === "create_avatar") {
    const f = family(args);
    const seed = typeof args.seed === "string" && args.seed ? args.seed : Math.random().toString(36).slice(2, 9);
    const state = shuffle(`${seed}-${f}`);
    const given = (args.options ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(given)) {
      if (!schema[f][k]) throw new ToolError(`unknown category "${k}" for ${f}; use one of ${Object.keys(schema[f]).join(", ")}`);
      if (typeof v !== "string" || !(schema[f][k].includes(v) || (takesColor(f as Family, k) && isHex(v)))) throw new ToolError(`"${String(v)}" is not valid for ${k}; use one of ${schema[f][k].join(", ")}`);
      state[f][k] = v;
    }
    const bg = args.background === undefined ? "transparent" : String(args.background);
    if (!BGS.includes(bg)) throw new ToolError(`background must be one of ${BGS.join(", ")}`);
    return { seed, ...result(f, state, bg, origin, sizeOf(args)) };
  }
  if (name === "random_avatar") {
    const f = family(args);
    const seed = typeof args.seed === "string" && args.seed ? args.seed : Math.random().toString(36).slice(2, 9);
    return { seed, ...result(f, shuffle(seed), "transparent", origin, sizeOf(args)) };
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
