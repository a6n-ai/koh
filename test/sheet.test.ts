import { writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { it } from "vitest";
import { DEFS, DEFAULTS } from "../src/lib/parts";
import { SCHEMA_HUMAN, humanSVG } from "../src/lib/human";

const OUT = process.env.KOH_SHEET;
const CROP: Record<string, string> = { hair: "60 20 392 480", eyes: "150 215 212 120", brows: "150 190 212 60", eyewear: "130 215 252 110", nose: "200 300 120 70", mouth: "130 350 252 160", accessory: "100 290 312 110" };
function sheet(key: string, opts: string[], over: Record<string, string> = {}, cols = 8, cell = 180, full = false) {
  const rows = Math.ceil(opts.length / cols);
  let body = "";
  opts.forEach((v, i) => {
    const st = { ...DEFAULTS.human, ...over, [key]: v };
    const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
    body += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#fff" stroke="#ddd"/><svg x="${x + 6}" y="${y + 6}" width="${cell - 12}" height="${cell - 28}" viewBox="${full ? "0 0 512 512" : CROP[key]}">${humanSVG(st)}</svg><text x="${x + cell / 2}" y="${y + cell - 8}" font-size="12" text-anchor="middle" font-family="sans-serif">${v}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}">${DEFS}${body}</svg>`;
  return new Resvg(svg).render().asPng();
}
it.skipIf(!OUT)("sheets", () => {
  const H = SCHEMA_HUMAN;
  writeFileSync(`${OUT}/hair-solid.png`, sheet("hair", H.hair, { hairFill: "solid", eyewear: "none", nose: "none", mouth: "none", brows: "none", eyes: "dot" }, 7, 200, true));
  writeFileSync(`${OUT}/hair-halftone.png`, sheet("hair", H.hair, { hairFill: "halftone", eyewear: "none", brows: "arched", nose: "long", mouth: "smile" }, 7, 200, true));
  writeFileSync(`${OUT}/hair-outline.png`, sheet("hair", H.hair, { hairFill: "outline", eyewear: "round", brows: "arched", nose: "long", mouth: "smile" }, 7, 200, true));
  writeFileSync(`${OUT}/nose.png`, sheet("nose", H.nose, { eyewear: "round" }, 9, 130));
  writeFileSync(`${OUT}/mouth.png`, sheet("mouth", H.mouth, { hair: "bald" }, 8, 190, true));
  writeFileSync(`${OUT}/eyes.png`, sheet("eyes", H.eyes, { eyewear: "none" }, 6, 190));
  writeFileSync(`${OUT}/brows.png`, sheet("brows", H.brows, { eyewear: "round" }, 5, 190));
  writeFileSync(`${OUT}/eyewear.png`, sheet("eyewear", H.eyewear, { brows: "arched" }, 4, 220));
  writeFileSync(`${OUT}/accessory.png`, sheet("accessory", H.accessory, { eyewear: "round", hair: "bald" }, 4, 220));
});
