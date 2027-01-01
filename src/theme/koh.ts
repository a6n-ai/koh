import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

// The landing page's ink, paper, display face and pill buttons, for the Astryx pages.
// After a change: pnpm exec astryx theme build src/theme/koh.ts
export const kohTheme = defineTheme({
  name: "koh",
  extends: neutralTheme,
  typography: { heading: { family: "Bricolage Grotesque Variable", fallbacks: "system-ui, sans-serif" } },
  tokens: {
    "--text-heading-1-weight": "700",
    "--text-heading-2-weight": "700",
    "--text-display-1-weight": "800",
    "--color-accent": ["#17141f", "#17141f"],
    "--color-background-body": ["#fffdf8", "#fffdf8"],
    "--color-background-surface": ["#fffdf8", "#fffdf8"],
  },
  components: { button: { base: { borderRadius: "999px" } }  },
});
