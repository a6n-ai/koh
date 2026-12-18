import { createFileRoute } from "@tanstack/react-router";
import { serverCard } from "../lib/site";

export const Route = createFileRoute("/.well-known/mcp/server-card.json")({
  server: {
    handlers: {
      GET: () => new Response(JSON.stringify(serverCard(), null, 2), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } }),
    },
  },
});
