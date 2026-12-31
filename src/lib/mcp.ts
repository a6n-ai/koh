import { PNG_SIZES, STYLE_IDS, checkPicks, draw, imagePath, isStyle, loadStyle, optionsSchema, sized, type Picks, type StyleId } from "./avatar";
import type { Measure } from "./render";
import { SHEET_MAX } from "./sheet";

export type Json = Record<string, unknown>;
export type Rpc = { id?: unknown; method?: unknown; params?: Json };
class ToolError extends Error {}

const style = { type: "string", enum: STYLE_IDS, description: "Avatar style. folk, kit and spark are a good start." };
const seed = { type: "string", maxLength: 64, description: "The same seed always draws the same avatar." };
const options = { type: "object", additionalProperties: { type: "string" }, description: "Parts and colours of the style; see list_options. Colours are rrggbb." };
const size = { type: "integer", enum: PNG_SIZES };
const format = { type: "string", enum: ["png"], description: "Also return the image inline (up to 512 px)." };
const tool = (name: string, title: string, description: string, properties: Json, required: string[]) => ({
  name,
  title,
  description,
  inputSchema: { type: "object" as const, additionalProperties: false, properties, required },
  annotations: { readOnlyHint: true, openWorldHint: false },
});

export const TOOLS = [
  tool("list_styles", "List styles", "The avatar styles.", {}, []),
  tool("list_options", "List options", "JSON Schema of every part and colour of one style.", { style }, ["style"]),
  tool("create_avatar", "Create avatar", "Make or change an avatar. Returns image URLs, an editor link and the SVG. Parts you leave out follow the seed.", { style, seed, options, size, format }, ["style"]),
  tool("avatar_variants", "Variants", "Several avatars of one style with different seeds.", { style, seed, options, count: { type: "integer", minimum: 1, maximum: 12 } }, ["style"]),
  tool("team_sheet", "Team sheet", `One image holding up to ${SHEET_MAX} avatars, one per seed (use names).`, { style, seeds: { type: "array", items: { type: "string", maxLength: 64 }, minItems: 1, maxItems: SHEET_MAX }, cols: { type: "integer", minimum: 1, maximum: 6 } }, ["style", "seeds"]),
];

const INSTRUCTIONS = "koh makes avatars. Call list_options for a style, then create_avatar. The returned URLs are stable and can be used in <img> tags.";

export const sizeOf = (args: Json) => {
  const n = args.size === undefined ? 512 : Number(args.size);
  if (!PNG_SIZES.includes(n)) throw new ToolError(`size must be one of ${PNG_SIZES.join(", ")}`);
  return n;
};

const newSeed = () => Math.random().toString(36).slice(2, 9);
const styleOf = (v: unknown): StyleId => {
  if (typeof v !== "string" || !isStyle(v)) throw new ToolError(`style must be one of ${STYLE_IDS.join(", ")}`);
  return v;
};

async function picksOf(id: StyleId, args: Json, fallback: string) {
  const s = await loadStyle(id);
  const given = args.options ?? {};
  if (typeof given !== "object" || Array.isArray(given)) throw new ToolError("options must be an object");
  const picks: Picks = { seed: fallback };
  for (const [k, v] of Object.entries(given as Json)) picks[k] = typeof v === "string" ? v.replace(/^#/, "") : String(v);
  const bad = checkPicks(s, picks);
  if (bad) throw new ToolError(`${bad}; call list_options for ${id}`);
  return { s, picks };
}

const links = (id: StyleId, picks: Picks, origin: string, n: number) => ({
  url: `${origin}/create?${new URLSearchParams({ style: id, ...picks })}`,
  imageUrl: `${origin}${imagePath(id, picks, "svg", n)}`,
  pngUrl: `${origin}${imagePath(id, picks, "png", n)}`,
});

// The frame measurer is WASM, so the server hands it in: the docs page imports this file.
async function run(name: string, args: Json, origin: string, measure?: () => Promise<Measure>): Promise<unknown> {
  if (name === "list_styles") return { styles: STYLE_IDS };
  if (!TOOLS.some((t) => t.name === name)) throw new ToolError(`unknown tool ${name}`);
  const id = styleOf(args.style);
  const base = typeof args.seed === "string" && args.seed ? args.seed : newSeed();
  if (name === "list_options") return optionsSchema(id, await loadStyle(id));
  if (name === "create_avatar") {
    const n = sizeOf(args);
    const { s, picks } = await picksOf(id, args, base);
    return { style: id, options: picks, ...links(id, picks, origin, n), svg: sized(draw(s, picks, picks.t === undefined || !measure ? undefined : { box: await measure() }), n) };
  }
  if (name === "avatar_variants") {
    const count = args.count === undefined ? 4 : Number(args.count);
    if (!Number.isInteger(count) || count < 1 || count > 12) throw new ToolError("count must be a whole number from 1 to 12");
    const { picks } = await picksOf(id, args, base);
    return { style: id, avatars: Array.from({ length: count }, (_, i) => ({ seed: `${base}-${i}`.slice(-64), ...links(id, { ...picks, seed: `${base}-${i}`.slice(-64) }, origin, 512) })) };
  }
  const seeds = args.seeds;
  if (!Array.isArray(seeds) || !seeds.length || seeds.length > SHEET_MAX || seeds.some((v) => typeof v !== "string" || !v || v.length > 64 || v.includes(",")))
    throw new ToolError(`seeds must be 1 to ${SHEET_MAX} strings of up to 64 characters, without commas`);
  const cols = args.cols === undefined ? Math.min(seeds.length, 4) : Number(args.cols);
  if (!Number.isInteger(cols) || cols < 1 || cols > 6) throw new ToolError("cols must be a whole number from 1 to 6");
  const query = new URLSearchParams({ seeds: seeds.join(","), cols: String(cols) });
  return { sheetUrl: `${origin}/sheet/${id}.png?${query}`, sheetSvgUrl: `${origin}/sheet/${id}.svg?${query}` };
}

export async function handleMcp(msg: Rpc, origin: string, measure?: () => Promise<Measure>): Promise<Json | null> {
  const id = msg.id ?? null;
  const ok = (r: unknown) => ({ jsonrpc: "2.0", id, result: r });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case "initialize":
      return ok({ protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "koh", title: "koh: Personas by a6n", version: "0.2.0" }, instructions: INSTRUCTIONS });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const p = msg.params ?? {};
      try {
        const out = await run(String(p.name), (p.arguments ?? {}) as Json, origin, measure);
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
