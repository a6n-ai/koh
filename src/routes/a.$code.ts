import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { ART_VERSION, PNG_SIZES, decode, svgOf } from "../lib/avatar";
import { overLimit } from "../lib/ratelimit";

type Kv = { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> };

export const Route = createFileRoute("/a/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (await overLimit("RENDER_LIMIT", request)) return new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        const code = params.code.replace(/\.svg$/, "");
        const size = Number(new URL(request.url).searchParams.get("size") ?? 512);
        if (!PNG_SIZES.includes(size)) return new Response(`size must be one of ${PNG_SIZES.join(", ")}`, { status: 400 });
        const key = `${ART_VERSION}:${code}:${size}`;
        const kv = (env as { AVATARS?: Kv }).AVATARS;
        let svg = (await kv?.get(key)) ?? null;
        if (!svg) {
          const d = decode(code);
          if (!d) return new Response("not a valid share code", { status: 404 });
          svg = svgOf(d.family, d.state, d.bg).replace('width="512" height="512"', `width="${size}" height="${size}"`);
          await kv?.put(key, svg);
        }
        return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" } });
      },
    },
  },
});
