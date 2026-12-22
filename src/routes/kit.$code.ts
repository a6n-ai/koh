import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { ART_VERSION, decode, svgOf } from "../lib/avatar";
import { brandKit } from "../lib/kit";
import { renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";

type Kv = { get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>; put(key: string, value: Uint8Array): Promise<void> };

export const Route = createFileRoute("/kit/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const limited = () => new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        if (await overLimit("RENDER_LIMIT", request)) return limited();
        const code = params.code.replace(/\.zip$/, "");
        const key = `${ART_VERSION}:${code}:kit`;
        const kv = (env as { AVATARS?: Kv }).AVATARS;
        const headers = { "content-type": "application/zip", "content-disposition": `attachment; filename="a6n-avatar-${code.slice(0, 12)}.zip"`, "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };
        const hit = await kv?.get(key, "arrayBuffer");
        if (hit) return new Response(hit, { headers });
        const d = decode(code);
        if (!d) return new Response("not a valid share code", { status: 404 });
        // A kit that is not cached is eight PNG renders, so it costs eight units of the image limit.
        for (let i = 0; i < 7; i++) if (await overLimit("RENDER_LIMIT", request)) return limited();
        const out = await brandKit(code, svgOf(d.family, d.state, d.bg), new URL(request.url).origin, renderPng);
        await kv?.put(key, out);
        return new Response(out, { headers });
      },
    },
  },
});
