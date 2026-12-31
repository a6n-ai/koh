import { createFileRoute } from "@tanstack/react-router";
import { STYLE_IDS } from "../lib/dicebear";
import { ORIGIN } from "../lib/site";

export const Route = createFileRoute("/schema.json")({
  server: {
    handlers: {
      GET: () => Response.json({ styles: Object.fromEntries(STYLE_IDS.map((id) => [id, `${ORIGIN}/s/${id}.json`])) }, { headers: { "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } }),
    },
  },
});
