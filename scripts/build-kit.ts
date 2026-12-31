// Writes src/lib/styles/kit.json from Lucide icons: `node scripts/build-kit.ts`. Add a name below for more.
import { readFileSync, writeFileSync } from "node:fs";

const ICONS = `bot brain cpu sparkles wand-sparkles terminal code braces git-branch bug database server hard-drive cloud network
  globe wifi plug webhook workflow mail send inbox message-circle phone bell megaphone calendar clock timer alarm-clock
  search filter settings wrench hammer pen-tool pencil brush palette scissors ruler paperclip link lock key shield
  fingerprint eye user users building-2 store truck package shopping-cart credit-card wallet banknote coins receipt
  calculator chart-pie chart-column chart-line trending-up target trophy flag bookmark star heart thumbs-up gift
  file-text folder archive clipboard-list list-checks book-open graduation-cap newspaper presentation image camera video
  mic headphones music play map map-pin compass navigation plane car bike utensils chef-hat coffee leaf sun moon zap
  flame droplet snowflake umbrella lightbulb rocket puzzle layers box blocks gauge activity stethoscope scale briefcase`.split(/\s+/);

const PASTELS = ["#9edfdc", "#edcba1", "#fac1bc", "#cecbfb", "#aad8f9", "#e0c5f1", "#a7e0c9", "#cbd8a7", "#ded2a0", "#f6c5ac", "#bbd1fe", "#f7bfcf", "#eec1e2", "#9fdded", "#b7ddb6"];

type El = { type: "element" | "component"; name: string; attributes?: Record<string, unknown>; children?: El[] };
const el = (name: string, attributes?: Record<string, unknown>, children?: El[]): El => ({ type: "element", name, ...(attributes && { attributes }), ...(children && { children }) });
const slot = (name: string): El => ({ type: "component", name });
const color = (name: string) => ({ type: "color", name });

// Lucide files are flat lists of self-closing shapes.
function shapes(icon: string): El[] {
  const svg = readFileSync(new URL(`../node_modules/lucide-static/icons/${icon}.svg`, import.meta.url), "utf8");
  return [...svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1).matchAll(/<([a-z]+)\s([^>]*?)\s*\/>/g)].map(([, name, attrs]) =>
    el(name, Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v === "currentColor" ? color("ink") : v]))),
  );
}

const definition = {
  meta: {
    creator: { name: "koh" },
    license: { name: "ISC", text: "Icons from Lucide (https://lucide.dev), ISC, Copyright (c) Lucide Contributors" },
  },
  // The 24-unit icon sits in a 36 canvas, drawn twice: an overlay tint, then a see-through layer on top.
  canvas: {
    width: 36,
    height: 36,
    elements: [
      el("g", { transform: "translate(6 6)", style: "mix-blend-mode:overlay" }, [slot("icon")]),
      el("g", { transform: "translate(6 6)", opacity: ".4" }, [slot("icon")]),
    ],
  },
  components: {
    icon: {
      width: 24,
      height: 24,
      variants: Object.fromEntries(
        ICONS.map((name) => [name, { elements: [el("g", { fill: "none", stroke: color("ink"), "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }, shapes(name))] }]),
      ),
    },
  },
  colors: { background: { values: PASTELS }, ink: { values: ["#000000", "#ffffff"], contrastTo: "background" } },
};

writeFileSync(new URL("../src/lib/styles/kit.json", import.meta.url), JSON.stringify(definition, null, 1) + "\n");
console.log(ICONS.length, "icons");
