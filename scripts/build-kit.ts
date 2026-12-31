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

const TILES = ["#4f46e5", "#7c3aed", "#c026d3", "#db2777", "#e11d48", "#dc2626", "#ea580c", "#d97706", "#65a30d", "#16a34a", "#059669", "#0d9488", "#0891b2", "#0284c7", "#2563eb", "#475569", "#16121f"];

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

const rect = (rx: number, fill: unknown) => el("rect", { width: "200", height: "200", rx: String(rx), fill });
const component = (variants: Record<string, { elements: El[]; weight?: number }>) => ({ width: 200, height: 200, variants });
const SHAPES = { squircle: 48, circle: 100, square: 0 };

const definition = {
  meta: {
    creator: { name: "koh" },
    license: { name: "ISC", text: "Icons from Lucide (https://lucide.dev), ISC, Copyright (c) Lucide Contributors" },
  },
  canvas: {
    width: 200,
    height: 200,
    elements: [
      slot("shape"),
      el("g", { transform: "translate(44 44) scale(4.66667)", fill: "none", stroke: color("ink"), "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }, [slot("icon")]),
    ],
  },
  components: {
    // Each shape is drawn twice: the tile colour, then a light-to-shade wash so any colour gets depth.
    shape: component(
      Object.fromEntries(
        Object.entries(SHAPES).map(([name, rx]) => [
          name,
          {
            weight: name === "squircle" ? 6 : 1,
            elements: [
              el("defs", undefined, [
                el("linearGradient", { id: "wash", x1: "0", y1: "0", x2: "1", y2: "1" }, [
                  el("stop", { offset: "0", "stop-color": "#ffffff", "stop-opacity": "0.22" }),
                  el("stop", { offset: "1", "stop-color": "#000000", "stop-opacity": "0.18" }),
                ]),
              ]),
              rect(rx, color("tile")),
              rect(rx, "url(#wash)"),
            ],
          },
        ]),
      ),
    ),
    icon: component(Object.fromEntries(ICONS.map((name) => [name, { elements: shapes(name) }]))),
  },
  colors: { tile: { values: TILES }, ink: { values: ["#ffffff"] } },
};

writeFileSync(new URL("../src/lib/styles/kit.json", import.meta.url), JSON.stringify(definition, null, 1) + "\n");
console.log(ICONS.length, "icons");
