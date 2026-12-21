import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { ART_VERSION, decode, svgOf } from "../lib/avatar";
import { CARD, cardSvg } from "../lib/card";
import { renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";

type Kv = { get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>; put(key: string, value: Uint8Array): Promise<void> };

const HEADERS = { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };

export const Route = createFileRoute("/og/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (await overLimit("RENDER_LIMIT", request)) return new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        const code = params.code.replace(/\.png$/, "");
        const key = `${ART_VERSION}:${code}:card`;
        const kv = (env as { AVATARS?: Kv }).AVATARS;
        const hit = await kv?.get(key, "arrayBuffer");
        if (hit) return new Response(hit, { headers: HEADERS });
        const d = decode(code);
        if (!d) return new Response("not a valid share code", { status: 404 });
        const out = await renderPng(cardSvg(svgOf(d.family, d.state, d.bg)), CARD.width);
        await kv?.put(key, out);
        return new Response(out, { headers: HEADERS });
      },
    },
  },
});
