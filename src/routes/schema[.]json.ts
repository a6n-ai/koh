import { createFileRoute } from "@tanstack/react-router";
import { optionsSchema } from "../lib/json-schema";

export const Route = createFileRoute("/schema.json")({
  server: {
    handlers: {
      GET: () => new Response(JSON.stringify(optionsSchema()), { headers: { "content-type": "application/schema+json", "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } }),
    },
  },
});
