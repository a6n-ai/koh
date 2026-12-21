import { Resvg, initWasm } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";

let ready: Promise<void> | undefined;

export async function renderPng(svg: string, size: number): Promise<Uint8Array<ArrayBuffer>> {
  ready ??= initWasm(wasm);
  await ready;
  return new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng() as Uint8Array<ArrayBuffer>;
}
