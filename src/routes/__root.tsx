/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import "@fontsource-variable/geist";
import css from "../styles.css?url";
import { Providers } from "../components/providers";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width,initial-scale=1" },
      { title: "Personas by a6n" },
      { name: "description", content: "Build hand-drawn avatars: faces, AI mascots and tool icons. Free, with an MCP server and llms.txt for AI agents." },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "icon", type: "image/svg+xml", href: "/a6n.svg" },
      { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "For AI agents" },
      { rel: "mcp-server", href: "/.well-known/mcp/server-card.json" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Personas by a6n",
          url: "https://koh.a6n.ai",
          applicationCategory: "DesignApplication",
          description: "Build hand-drawn avatars: faces, AI mascots and tool icons. Free, with an MCP server for AI agents.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }),
      },
    ],
  }),
  component: () => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Providers>
          <Outlet />
        </Providers>
        <Scripts />
      </body>
    </html>
  ),
});
