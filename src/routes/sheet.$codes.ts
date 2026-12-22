import { createFileRoute } from "@tanstack/react-router";
import { decode, svgOf } from "../lib/avatar";
import { renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";
import { SHEET_MAX, sheetSvg } from "../lib/sheet";

const HEADERS = { "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };

export const Route = createFileRoute("/sheet/$codes")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const limited = () => new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        if (await overLimit("RENDER_LIMIT", request)) return limited();
        const svgOut = /\.svg$/.test(params.codes);
        const codes = params.codes.replace(/\.(png|svg)$/, "").split(",");
        if (!codes.length || codes.length > SHEET_MAX) return new Response(`give 1 to ${SHEET_MAX} share codes separated by commas`, { status: 400 });
        // One unit is charged above; a bigger sheet draws more, so it costs one more unit per three avatars.
        for (let i = 0; i < Math.ceil(codes.length / 3); i++) if (await overLimit("RENDER_LIMIT", request)) return limited();
        const decoded = codes.map(decode);
        if (decoded.some((d) => !d)) return new Response("not a valid share code", { status: 404 });
        const cols = Number(new URL(request.url).searchParams.get("cols") ?? Math.min(codes.length, 4));
        const svg = sheetSvg(decoded.map((d) => svgOf(d!.family, d!.state, d!.bg)), Number.isInteger(cols) ? cols : 4);
        if (svgOut) return new Response(svg, { headers: { ...HEADERS, "content-type": "image/svg+xml" } });
        return new Response(await renderPng(svg, 1024), { headers: { ...HEADERS, "content-type": "image/png" } });
      },
    },
  },
});
