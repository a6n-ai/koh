import { PNG_SIZES, schema, type Family } from "./avatar";
import { TOOLS } from "./mcp";

export const ORIGIN = "https://koh.a6n.ai";

const families: Family[] = ["human", "ai", "tool"];

export function llmsTxt(): string {
  const parts = families
    .map((f) => `- ${f}: ${Object.entries(schema[f]).map(([k, v]) => `${k} (${v.length})`).join(", ")}`)
    .join("\n");
  const tools = TOOLS.map((t) => `- ${t.name}: ${t.description}`).join("\n");
  return `# koh: Personas by a6n

> Build avatars: faces, AI mascots and tool icons, in one hand-drawn style. Free, no sign-up. An agent can make one with the MCP server or a plain URL.

## MCP server

- Endpoint: ${ORIGIN}/mcp (streamable HTTP, stateless JSON-RPC 2025-03-26, POST only, no auth)
- Server card: ${ORIGIN}/.well-known/mcp/server-card.json
- Add it to a client: \`claude mcp add --transport http koh ${ORIGIN}/mcp\`

${tools}

## Plain URLs

- Editor: ${ORIGIN}/create?face=<code> opens a share code in the editor.
- Options: ${ORIGIN}/schema.json is the JSON Schema of every family's options.
- Image: ${ORIGIN}/a/<code>.svg?size=512 is the SVG for a code and ${ORIGIN}/a/<code>.png?size=512 the PNG. Sizes: ${PNG_SIZES.join(", ")}. Tools take format "png" to return the PNG inline (up to 512 px).
- Animated: ${ORIGIN}/a/<code>.svg?animate=1 is an SVG that blinks and bobs.
- Sheet: ${ORIGIN}/sheet/<code>,<code>.png?cols=4 puts up to 12 avatars on one sheet (no names).
- Brand kit: ${ORIGIN}/kit/<code>.zip is a zip with the SVG, a PNG at every size, the share code and a README.
- Occasions: pass "occasion" (christmas, birthday, new-year, valentines, graduation) to the MCP create_avatar, edit_avatar, avatar_variants, team_sheet or random_avatar tool, for example a Santa hat and beard for christmas.
- Docs: ${ORIGIN}/docs
- Random landing wall: ${ORIGIN}/

## Share codes

A family letter (h, a or t), a background character, then one character per option in schema order. A custom colour (background, skin, hair, AI fill or accent, tool accent) is "-" in that run with its six hex digits after a ".", in the order they occur. To change a code, use edit_avatar; to read one, decode_avatar. Never edit a code by hand.

## What you can set

${parts}

Every category also accepts "none". Numbers are how many values each category has. Use list_parts for the names.

## Limits

60 MCP requests a minute per IP (120 for images), request bodies up to 16 KB, up to 10 messages per batch. Over the limit answers 429 with retry-after.
`;
}

export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server-card.schema.json",
    name: "ai.a6n.koh/personas",
    title: "koh: Personas by a6n",
    description: "Create hand-drawn avatars (faces, AI mascots, tool icons) and get share codes, editor links and SVGs.",
    version: "0.1.0",
    websiteUrl: ORIGIN,
    remotes: [{ type: "streamable-http", url: `${ORIGIN}/mcp` }],
    tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
  };
}
