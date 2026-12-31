import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
// The renderer has no system fonts, so text needs one shipped with it (Geist, OFL).
import font from "./fonts/geist-semibold.bin";
import type { Measure } from "./render";

let ready: Promise<void> | undefined;

const load = () => (ready ??= initWasm(wasm));

// Bounding boxes for frozen frames; the same numbers a browser's getBBox gives.
export async function measurer(): Promise<Measure> {
  await load();
  return (markup) => {
    const image = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">${markup}</svg>`);
    const found = image.getBBox();
    // Copied out, then freed: WASM memory is not collected.
    const box = found && { x: found.x, y: found.y, width: found.width, height: found.height };
    found?.free();
    image.free();
    return box;
  };
}

export async function renderPng(svg: string, size: number): Promise<Uint8Array<ArrayBuffer>> {
  await load();
  return new Resvg(svg, { fitTo: { mode: "width", value: size }, font: { fontBuffers: [new Uint8Array(font)], defaultFontFamily: "Geist" } }).render().asPng() as Uint8Array<ArrayBuffer>;
}
