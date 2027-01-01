import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // Seeds and colours are plain strings; the default parser would read "1e5" as a number.
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultViewTransition: true,
    parseSearch: (q) => Object.fromEntries(new URLSearchParams(q)),
    stringifySearch: (o) => {
      const q = new URLSearchParams(JSON.parse(JSON.stringify(o))).toString();
      return q ? `?${q}` : "";
    },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
