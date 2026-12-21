import { type Json, type Rpc, handleMcp, sizeOf } from "./mcp";
import { renderPng } from "./png";

const b64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};

// Server only: the PNG renderer is WASM, so this lives apart from mcp.ts (which the docs page imports into the browser bundle).
export async function handleMcpAsync(msg: Rpc, origin: string): Promise<Json | null> {
  const res = handleMcp(msg, origin);
  const args = (msg.params?.arguments ?? {}) as Json;
  if (!res || msg.method !== "tools/call" || args.format !== "png") return res;
  const r = res.result as { isError?: boolean; content: Json[] } | undefined;
  if (!r || r.isError) return res;
  const out = JSON.parse(String(r.content[0].text)) as { svg?: string };
  if (!out.svg) return res;
  const size = Math.min(sizeOf(args), 512);
  r.content.push({ type: "image", data: b64(await renderPng(out.svg, size)), mimeType: "image/png" });
  return res;
}
