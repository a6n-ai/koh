import { createFileRoute } from "@tanstack/react-router";
import { PNG_SIZES, checkPicks, draw, isStyle, loadStyle, optionsSchema, sized } from "../lib/avatar";
import { measurer, renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";

const HEADERS = { "cache-control": "public, max-age=86400", "access-control-allow-origin": "*" };

export const Route = createFileRoute("/s/$file")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (await overLimit("RENDER_LIMIT", request)) return new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        const [, id, type] = /^(.+)\.(svg|png|json)$/.exec(params.file) ?? [];
        if (!id || !isStyle(id)) return new Response("unknown style", { status: 404 });
        const { size = "512", ...picks } = Object.fromEntries(new URL(request.url).searchParams);
        if (!PNG_SIZES.includes(Number(size))) return new Response(`size must be one of ${PNG_SIZES.join(", ")}`, { status: 400 });
        const style = await loadStyle(id);
        if (type === "json") return Response.json(optionsSchema(id, style), { headers: { ...HEADERS, "content-type": "application/schema+json" } });
        const bad = checkPicks(style, picks);
        if (bad) return new Response(bad, { status: 400 });
        const svg = draw(style, picks, picks.t === undefined ? undefined : { box: await measurer() });
        if (type === "png") return new Response(await renderPng(svg, Number(size)), { headers: { ...HEADERS, "content-type": "image/png" } });
        return new Response(sized(svg, Number(size)), { headers: { ...HEADERS, "content-type": "image/svg+xml" } });
      },
    },
  },
});
