import { PNG_SIZES, STYLE_IDS } from "./avatar";
import { TOOLS } from "./mcp";

export const ORIGIN = "https://koh.a6n.ai";

export function llmsTxt(): string {
  const tools = TOOLS.map((t) => `- ${t.name}: ${t.description}`).join("\n");
  return `# koh: Personas by a6n

> Build avatars: faces, tool icons, mascots and more. Free, no sign-up. An agent can make one with the MCP server or a plain URL.

## MCP server

- Endpoint: ${ORIGIN}/mcp (streamable HTTP, stateless JSON-RPC 2025-03-26, POST only, no auth)
- Server card: ${ORIGIN}/.well-known/mcp/server-card.json
- Add it to a client: \`claude mcp add --transport http koh ${ORIGIN}/mcp\`

${tools}

## Plain URLs

- Styles: ${STYLE_IDS.join(", ")}
- Image: ${ORIGIN}/s/<style>.svg?seed=ana or .png. Add &size= (${PNG_SIZES.join(", ")}), &animate=1 (SVG movement), &t=<seconds> (one frame of it, SVG or PNG), <part>=<value> or <name>Color=<rrggbb>.
- Options: ${ORIGIN}/s/<style>.json is the JSON Schema of a style's options; ${ORIGIN}/schema.json lists them all.
- Sheet: ${ORIGIN}/sheet/<style>.png?seeds=ana,bo&cols=2 puts up to 12 avatars on one image.
- Editor: ${ORIGIN}/create?style=<style>&seed=ana
- Docs: ${ORIGIN}/docs

## Limits

60 MCP requests a minute per IP (120 for images), request bodies up to 16 KB, up to 10 messages per batch. Over the limit answers 429 with retry-after.
`;
}

export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server-card.schema.json",
    name: "ai.a6n.koh/personas",
    title: "koh: Personas by a6n",
    description: "Create hand-drawn avatars (faces, tool icons, mascots and more) and get image URLs, editor links and SVGs.",
    version: "0.2.0",
    websiteUrl: ORIGIN,
    remotes: [{ type: "streamable-http", url: `${ORIGIN}/mcp` }],
    tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
  };
}
