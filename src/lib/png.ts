import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
// The renderer has no system fonts, so text needs one shipped with it (Geist, OFL).
import font from "./fonts/geist-semibold.bin";

let ready: Promise<void> | undefined;

export async function renderPng(svg: string, size: number): Promise<Uint8Array<ArrayBuffer>> {
  ready ??= initWasm(wasm);
  await ready;
  return new Resvg(svg, { fitTo: { mode: "width", value: size }, font: { fontBuffers: [new Uint8Array(font)], defaultFontFamily: "Geist" } }).render().asPng() as Uint8Array<ArrayBuffer>;
}
