import { createFileRoute } from "@tanstack/react-router";
import { checkPicks, draw, isStyle, loadStyle } from "../lib/dicebear";
import { renderPng } from "../lib/png";
import { overLimit } from "../lib/ratelimit";
import { SHEET_MAX, sheetSvg } from "../lib/sheet";

const HEADERS = { "cache-control": "public, max-age=86400", "access-control-allow-origin": "*" };

// /sheet/<style>.png?seeds=ana,bo&cols=2
export const Route = createFileRoute("/sheet/$file")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const limited = () => new Response("rate limit exceeded", { status: 429, headers: { "retry-after": "60" } });
        if (await overLimit("RENDER_LIMIT", request)) return limited();
        const [, id, type] = /^(.+)\.(svg|png)$/.exec(params.file) ?? [];
        if (!id || !isStyle(id)) return new Response("unknown style", { status: 404 });
        const query = new URL(request.url).searchParams;
        const seeds = (query.get("seeds") ?? "").split(",").filter(Boolean);
        if (!seeds.length || seeds.length > SHEET_MAX) return new Response(`give 1 to ${SHEET_MAX} seeds separated by commas`, { status: 400 });
        const style = await loadStyle(id);
        const bad = seeds.map((seed) => checkPicks(style, { seed })).find(Boolean);
        if (bad) return new Response(bad, { status: 400 });
        // One unit is charged above; a bigger sheet draws more, so it costs one more unit per three avatars.
        for (let i = 0; i < Math.ceil(seeds.length / 3); i++) if (await overLimit("RENDER_LIMIT", request)) return limited();
        const cols = Number(query.get("cols") ?? Math.min(seeds.length, 4));
        const svg = sheetSvg(seeds.map((seed) => draw(style, { seed })), Number.isInteger(cols) ? cols : 4);
        if (type === "svg") return new Response(svg, { headers: { ...HEADERS, "content-type": "image/svg+xml" } });
        return new Response(await renderPng(svg, 1024), { headers: { ...HEADERS, "content-type": "image/png" } });
      },
    },
  },
});
