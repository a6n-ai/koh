import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { ART_VERSION, PNG_SIZES, animatedSvg, decode, svgOf } from "../lib/avatar";
import { renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";

type Kv = {
  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  get(key: string): Promise<string | null>;
  put(key: string, value: string | ArrayBuffer | Uint8Array): Promise<void>;
};

const HEADERS = { "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };

export const Route = createFileRoute("/a/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (await overLimit("RENDER_LIMIT", request)) return new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        const png = /\.png$/.test(params.code);
        const code = params.code.replace(/\.(svg|png)$/, "");
        const size = Number(new URL(request.url).searchParams.get("size") ?? 512);
        if (!PNG_SIZES.includes(size)) return new Response(`size must be one of ${PNG_SIZES.join(", ")}`, { status: 400 });
        const animate = !png && new URL(request.url).searchParams.get("animate") === "1";
        const key = `${ART_VERSION}:${code}:${size}${png ? ":png" : ""}${animate ? ":anim" : ""}`;
        const kv = (env as { AVATARS?: Kv }).AVATARS;
        if (png) {
          const hit = await kv?.get(key, "arrayBuffer");
          if (hit) return new Response(hit, { headers: { ...HEADERS, "content-type": "image/png" } });
        } else {
          const hit = await kv?.get(key);
          if (hit) return new Response(hit, { headers: { ...HEADERS, "content-type": "image/svg+xml" } });
        }
        const d = decode(code);
        if (!d) return new Response("not a valid share code", { status: 404 });
        const svg = animate ? animatedSvg(d.family, d.state, d.bg) : svgOf(d.family, d.state, d.bg);
        if (png) {
          const out = await renderPng(svg, size);
          await kv?.put(key, out);
          return new Response(out, { headers: { ...HEADERS, "content-type": "image/png" } });
        }
        const sized = svg.replace('width="512" height="512"', `width="${size}" height="${size}"`);
        await kv?.put(key, sized);
        return new Response(sized, { headers: { ...HEADERS, "content-type": "image/svg+xml" } });
      },
    },
  },
});
