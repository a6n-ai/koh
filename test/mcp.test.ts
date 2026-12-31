import { describe, expect, it } from "vitest";
import { handleMcp } from "../src/lib/mcp";
import { SHEET_MAX } from "../src/lib/sheet";

const call = async (name: string, args: Record<string, unknown>) => ((await handleMcp({ id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x")) as any).result;
const body = async (name: string, args: Record<string, unknown>) => JSON.parse((await call(name, args)).content[0].text);

describe("mcp", () => {
  it("creates a repeatable avatar with links that carry its options", async () => {
    const a = await body("create_avatar", { style: "koh-face", seed: "a", options: { hairColor: "#ff0000" } });
    expect(a.svg).toContain("<svg width=\"512\"");
    expect(a.imageUrl).toBe("https://x/s/koh-face.svg?seed=a&hairColor=ff0000&size=512");
    expect((await body("create_avatar", { style: "koh-face", seed: "a", options: { hairColor: "ff0000" } })).svg).toBe(a.svg);
  });

  it("rejects unknown styles, options and sizes", async () => {
    for (const args of [{ style: "nope" }, { style: "koh-face", options: { hair: "nope" } }, { style: "koh-face", size: 7 }]) expect((await call("create_avatar", args)).isError).toBe(true);
    expect((await call("team_sheet", { style: "koh-ai", seeds: Array(SHEET_MAX + 1).fill("a") })).isError).toBe(true);
    expect((await call("nothing", {})).isError).toBe(true);
  });

  it("lists options, variants and a team sheet", async () => {
    expect((await body("list_options", { style: "koh-tool" })).properties.object.enum).toContain("bell");
    expect((await body("avatar_variants", { style: "koh-ai", count: 3, seed: "v" })).avatars).toHaveLength(3);
    expect((await body("team_sheet", { style: "lorelei", seeds: ["ana", "bo"] })).sheetUrl).toBe("https://x/sheet/lorelei.png?seeds=ana%2Cbo&cols=2");
  });
});
