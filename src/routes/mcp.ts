import { createFileRoute } from "@tanstack/react-router";
import { handleMcpAsync, wantsPng } from "../lib/mcp-png";
import { overLimit } from "../lib/ratelimit";

const MAX_BODY = 16_384;
const MAX_BATCH = 10;
const MAX_INLINE_PNG = 2;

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
        if (await overLimit("MCP_LIMIT", request)) {
          return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "rate limit exceeded, try again in a minute" } }), {
            status: 429,
            headers: { "content-type": "application/json", "retry-after": "60", "access-control-allow-origin": "*" },
          });
        }
        if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "request too large" } }, 413);
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }, 400);
        }
        const origin = new URL(request.url).origin;
        const msgs = Array.isArray(body) ? body : [body];
        if (msgs.length > MAX_BATCH) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: `at most ${MAX_BATCH} messages per request` } }, 400);
        // An inline PNG is a WASM render: cap them per request, run them one at a time, and charge each to the image limit.
        const out: unknown[] = [];
        let pngs = 0;
        for (const m of msgs) {
          const msg = m ?? {};
          const allow = !wantsPng(msg) || (pngs < MAX_INLINE_PNG && !(await overLimit("RENDER_LIMIT", request)));
          if (wantsPng(msg) && allow) pngs++;
          const r = await handleMcpAsync(msg, origin, allow);
          if (r !== null) out.push(r);
        }
        if (!out.length) return new Response(null, { status: 202 });
        return json(Array.isArray(body) ? out : out[0]);
      },
    },
  },
});
