import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { decode, svgOf } from "../lib/avatar";

// Bump when any part is redrawn: the cached SVG for a share code is only valid for one drawing of the parts.
const ART_VERSION = "v1";

type Kv = { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> };

export const Route = createFileRoute("/a/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const code = params.code.replace(/\.svg$/, "");
        const size = Number(new URL(request.url).searchParams.get("size") ?? 512);
        if (!Number.isInteger(size) || size < 16 || size > 2048) return new Response("size must be 16 to 2048", { status: 400 });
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
