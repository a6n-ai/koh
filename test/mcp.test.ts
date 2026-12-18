import { describe, expect, it } from "vitest";
import { handleMcp } from "../src/lib/mcp";

const call = (name: string, args: object) => handleMcp({ id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test") as any;
const body = (r: any) => JSON.parse(r.result.content[0].text);

describe("mcp", () => {
  it("lists tools and ignores notifications", () => {
    expect((handleMcp({ id: 1, method: "tools/list" }, "") as any).result.tools).toHaveLength(4);
    expect(handleMcp({ method: "notifications/initialized" }, "")).toBeNull();
  });

  it("creates an avatar whose code decodes back to the same options", () => {
    const made = body(call("create_avatar", { family: "human", options: { hair: "afroBig", eyewear: "round" } }));
    expect(made.options.hair).toBe("afroBig");
    expect(made.svg).toContain("<svg");
    const back = body(call("decode_avatar", { code: made.code }));
    expect(back.options).toEqual(made.options);
    expect(made.url).toBe(`https://x.test/create?face=${made.code}`);
  });

  it("gives a finished face when only some options are named", () => {
    const o = body(call("create_avatar", { family: "human", options: { hair: "afroBig" } })).options;
    expect([o.eyes, o.nose, o.mouth, o.brows]).not.toContain("none");
    const t = body(call("create_avatar", { family: "tool", options: { object: "bell" } })).options;
    expect([t.eyes, t.mouth]).not.toContain("none");
  });

  it("lists every category and value of every family in the create_avatar schema", () => {
    const tools = (handleMcp({ id: 1, method: "tools/list" }, "") as any).result.tools;
    const props = tools.find((t: any) => t.name === "create_avatar").inputSchema.properties.options.properties;
    expect(props.hair.enum).toContain("afroBig");
    expect(props.ears.enum).toContain("pointy");
    expect(props.shape.enum).toContain("heart");
    expect(props.object.enum).toContain("bell");
    expect(Object.keys(props)).toEqual(expect.arrayContaining(["skin", "eyes", "brows", "eyewear", "nose", "mouth", "hair", "hairFill", "accessory", "fill", "top", "side", "extra", "accent"]));
  });

  it("accepts any #rrggbb for colour categories only", () => {
    const ok = body(call("create_avatar", { family: "ai", options: { fill: "#123abc", accent: "#fedcba" } }));
    expect([ok.options.fill, ok.options.accent]).toEqual(["#123abc", "#fedcba"]);
    expect(ok.code).toContain(".123abcfedcba");
    const bad = (handleMcp({ id: 1, method: "tools/call", params: { name: "create_avatar", arguments: { family: "ai", options: { shape: "#123abc" } } } }, "") as any).result;
    expect(bad.isError).toBe(true);
  });

  it("rejects bad values with the valid list", () => {
    const r = call("create_avatar", { family: "ai", options: { shape: "cube" } });
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("round");
  });

  it("is deterministic for a seed", () => {
    expect(body(call("random_avatar", { family: "tool", seed: "a" })).code).toBe(body(call("random_avatar", { family: "tool", seed: "a" })).code);
  });
});
