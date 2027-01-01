/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import "@fontsource-variable/geist";
import "@fontsource-variable/bricolage-grotesque";
import display from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url";
import { NotFound } from "../components/not-found";
import { ORIGIN } from "../lib/site";
import css from "../styles.css?url";
import { Providers } from "../components/providers";
import { ToTop } from "../components/to-top";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width,initial-scale=1" },
      { title: "koh: every name has a face" },
      { property: "og:title", content: "koh: every name has a face" },
      { property: "og:description", content: "Every name has a face. Hand-drawn avatars from one URL." },
      { property: "og:image", content: `${ORIGIN}/og.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Build hand-drawn avatars: faces, AI mascots and tool icons. Free, with an MCP server and llms.txt for AI agents." },
    ],
    links: [
      { rel: "preload", as: "font", type: "font/woff2", href: display, crossOrigin: "anonymous" },
      { rel: "stylesheet", href: css },
      { rel: "icon", type: "image/svg+xml", href: "/s/spark.svg?seed=koh" },
      { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "For AI agents" },
      { rel: "mcp-server", href: "/.well-known/mcp/server-card.json" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "koh",
          url: "https://koh.a6n.ai",
          applicationCategory: "DesignApplication",
          description: "Build hand-drawn avatars: faces, AI mascots and tool icons. Free, with an MCP server for AI agents.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }),
      },
    ],
  }),
  notFoundComponent: NotFound,
  component: () => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Providers>
          <Outlet />
          <ToTop />
        </Providers>
        <Scripts />
      </body>
    </html>
  ),
});
