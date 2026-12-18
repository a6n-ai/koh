import { createFileRoute } from "@tanstack/react-router";
import { handleMcp } from "../lib/mcp";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*" } });

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      OPTIONS: () =>
        new Response(null, {
          status: 204,
          headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type, mcp-protocol-version" },
        }),
      GET: () => new Response("POST JSON-RPC here", { status: 405, headers: { allow: "POST" } }),
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }, 400);
        }
        const origin = new URL(request.url).origin;
        const msgs = Array.isArray(body) ? body : [body];
        const out = msgs.map((m) => handleMcp(m ?? {}, origin)).filter((r) => r !== null);
        if (!out.length) return new Response(null, { status: 202 });
        return json(Array.isArray(body) ? out : out[0]);
      },
    },
  },
});
