import { imagePath, type Picks, type StyleId } from "./avatar";
import { ORIGIN } from "./site";

export type Snippet = { name: string; code: string };
export type Output = { type: "svg" | "png"; size: number };

// Copy-ready ways to get exactly this avatar.
export function snippets(id: StyleId, picks: Picks, { type, size }: Output): Snippet[] {
  // PNG is a still, so it never asks for movement.
  const { animate, ...still } = picks;
  const url = ORIGIN + imagePath(id, type === "svg" ? picks : still, type, size);
  const { seed = "", ...options } = still;
  const rpc = { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "create_avatar", arguments: { style: id, seed, ...(Object.keys(options).length && { options }), size } } };
  // A quote inside a single-quoted shell string has to close it, escape, and reopen.
  const quoted = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`;
  return [
    { name: "URL", code: url },
    { name: "HTML", code: `<img src="${url.replace(/&/g, "&amp;")}" width="${size}" height="${size}" alt="">` },
    { name: "Markdown", code: `![avatar](${url})` },
    { name: "React", code: `<img src={${JSON.stringify(url)}} width={${size}} height={${size}} alt="" />` },
    { name: "curl", code: `curl -o avatar.${type} ${quoted(url)}` },
    { name: "MCP", code: `curl -s ${ORIGIN}/mcp -H 'content-type: application/json' -d ${quoted(JSON.stringify(rpc))}` },
  ];
}
