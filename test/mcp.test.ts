import { llmsTxt, serverCard } from "../src/lib/site";
import { describe, expect, it, vi } from "vitest";
import { handleMcp } from "../src/lib/mcp";
import { handleMcpAsync } from "../src/lib/mcp-png";

vi.mock("../src/lib/png", () => ({ renderPng: async (_svg: string, size: number) => new Uint8Array([size & 255, 2, 3]) }));

const call = (name: string, args: object) => handleMcp({ id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test") as any;
const body = (r: any) => JSON.parse(r.result.content[0].text);

describe("mcp", () => {
  it("lists tools and ignores notifications", () => {
    expect((handleMcp({ id: 1, method: "tools/list" }, "") as any).result.tools).toHaveLength(8);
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

  it("varies what it fills in, and repeats with a seed", () => {
    const make = (family: string, seed?: string) => body(call("create_avatar", { family, options: family === "human" ? { hair: "afroBig" } : {}, seed })).options;
    const faces = Array.from({ length: 8 }, (_, i) => make("human", `vary${i}`));
    expect(new Set(faces.map((o) => o.nose)).size).toBeGreaterThan(2);
    expect(new Set(faces.map((o) => o.ears)).size).toBeGreaterThan(2);
    expect(faces.every((o) => o.hair === "afroBig" && o.eyes !== "none" && o.mouth !== "none")).toBe(true);
    for (const f of ["ai", "tool"]) {
      const a = Array.from({ length: 8 }, () => make(f));
      expect(a.every((o) => o.eyes !== "none" && o.mouth !== "none")).toBe(true);
      expect(new Set(a.map((o) => o.eyes + o.mouth)).size).toBeGreaterThan(2);
    }
    expect(make("human", "s1")).toEqual(make("human", "s1"));
  });

  it("leaves a category empty only when none is sent", () => {
    const o = body(call("create_avatar", { family: "human", options: { nose: "none", eyes: "none", ears: "none", mouth: "none" }, seed: "x" })).options;
    expect([o.nose, o.eyes, o.ears, o.mouth]).toEqual(["none", "none", "none", "none"]);
    const omitted = body(call("create_avatar", { family: "human", seed: "x" })).options;
    expect([omitted.nose, omitted.eyes, omitted.mouth]).not.toContain("none");
    const ai = body(call("create_avatar", { family: "ai", options: { eyes: "none", mouth: "none", top: "none" }, seed: "x" })).options;
    expect([ai.eyes, ai.mouth, ai.top]).toEqual(["none", "none", "none"]);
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

describe("agent discovery", () => {
  it("initialize carries instructions; tools are annotated read-only", () => {
    const init = (handleMcp({ id: 1, method: "initialize" }, "") as any).result;
    expect(init.instructions).toContain("create_avatar");
    const tools = (handleMcp({ id: 2, method: "tools/list" }, "") as any).result.tools;
    expect(tools.every((t: any) => t.annotations.readOnlyHint && t.title)).toBe(true);
  });

  it("llms.txt and the server card name every tool and the endpoint", () => {
    const txt = llmsTxt();
    const card = serverCard();
    for (const n of ["list_parts", "create_avatar", "random_avatar", "decode_avatar"]) {
      expect(txt).toContain(n);
      expect(card.tools.map((t) => t.name)).toContain(n);
    }
    expect(card.remotes[0].url).toBe("https://koh.a6n.ai/mcp");
    expect(txt).toContain("/.well-known/mcp/server-card.json");
  });
});

describe("edit and variants", () => {
  it("edit_avatar changes only what is named", () => {
    const made = body(call("create_avatar", { family: "human", options: { hair: "afroBig", nose: "tall" }, seed: "e1" }));
    const edited = body(call("edit_avatar", { code: made.code, options: { eyewear: "round", skin: "#c08457" }, background: "#aabbcc" }));
    expect(edited.options).toEqual({ ...made.options, eyewear: "round", skin: "#c08457" });
    expect(edited.code).toContain(".aabbcc");
  });

  it("avatar_variants returns different avatars that share the given options", () => {
    const out = body(call("avatar_variants", { family: "human", count: 6, options: { hairFill: "#5a3a22" }, seed: "v1" }));
    expect(out.avatars).toHaveLength(6);
    expect(out.avatars.every((a: any) => a.options.hairFill === "#5a3a22" && !("svg" in a))).toBe(true);
    expect(new Set(out.avatars.map((a: any) => a.code)).size).toBe(6);
    expect(body(call("avatar_variants", { family: "human", count: 6, options: { hairFill: "#5a3a22" }, seed: "v1" })).avatars.map((a: any) => a.code)).toEqual(out.avatars.map((a: any) => a.code));
  });

  it("rejects a bad count or background", () => {
    const err = (name: string, args: object) => (handleMcp({ id: 1, method: "tools/call", params: { name, arguments: args } }, "") as any).result.isError;
    expect(err("avatar_variants", { family: "ai", count: 99 })).toBe(true);
    expect(err("create_avatar", { family: "ai", background: "red" })).toBe(true);
  });
});

describe("png output", () => {
  it("links a PNG for every result", () => {
    const made = body(call("create_avatar", { family: "ai", size: 128 }));
    expect(made.pngUrl).toMatch(new RegExp(`^https://x.test/a/${made.code}\\.png\\?size=128&v=`));
  });

  it("lists format png on the tools that return one image", () => {
    const tools = (handleMcp({ id: 1, method: "tools/list" }, "") as any).result.tools;
    for (const n of ["create_avatar", "edit_avatar", "random_avatar", "decode_avatar"]) expect(tools.find((t: any) => t.name === n).inputSchema.properties.format.enum).toEqual(["png"]);
  });
});

describe("inline png", () => {
  const ask = (name: string, args: object) => handleMcpAsync({ id: 1, method: "tools/call", params: { name, arguments: args } }, "https://x.test") as Promise<any>;

  it("adds an image block when format is png and caps it at 512", async () => {
    const r = await ask("create_avatar", { family: "tool", size: 2048, format: "png" });
    expect(r.result.content.map((c: any) => c.type)).toEqual(["text", "image"]);
    expect(r.result.content[1].mimeType).toBe("image/png");
    expect(Buffer.from(r.result.content[1].data, "base64")[0]).toBe(512 & 255);
  });

  it("refuses an inline png once the request has used its allowance", async () => {
    const r = await handleMcpAsync({ id: 1, method: "tools/call", params: { name: "create_avatar", arguments: { family: "tool", format: "png" } } }, "https://x.test", false);
    expect((r as any).result.isError).toBe(true);
    expect((r as any).result.content).toHaveLength(1);
  });

  it("leaves other calls and errors alone", async () => {
    expect((await ask("create_avatar", { family: "tool" })).result.content).toHaveLength(1);
    expect((await ask("avatar_variants", { family: "tool", format: "png" })).result.content).toHaveLength(1);
    const bad = await ask("create_avatar", { family: "nope", format: "png" });
    expect(bad.result.isError).toBe(true);
    expect(bad.result.content).toHaveLength(1);
  });
});

describe("team_sheet", () => {
  it("makes a sheet from a family and count, repeatably", () => {
    const a = body(call("team_sheet", { family: "human", count: 5, seed: "t" }));
    const b = body(call("team_sheet", { family: "human", count: 5, seed: "t" }));
    expect(a.codes).toHaveLength(5);
    expect(a.codes).toEqual(b.codes);
    expect(new Set(a.codes).size).toBe(5);
    expect(a.cols).toBe(4);
    expect(a.svg).toContain("<svg");
    expect(a.sheetUrl).toBe(`https://x.test/sheet/${a.codes.join(",")}.png?cols=4`);
  });

  it("takes existing codes, and refuses bad input", () => {
    const one = body(call("create_avatar", { family: "ai" })).code;
    const two = body(call("create_avatar", { family: "tool" })).code;
    const s = body(call("team_sheet", { codes: [one, two], cols: 2 }));
    expect(s.codes).toEqual([one, two]);
    expect(call("team_sheet", { codes: [one, "nope"] }).result.isError).toBe(true);
    expect(call("team_sheet", { family: "human", count: 13 }).result.isError).toBe(true);
    expect(call("team_sheet", { codes: [] }).result.isError).toBe(true);
  });
});

describe("expressions", () => {
  it("every mood uses values that exist in every family", async () => {
    const { schema, defaultState } = await import("../src/lib/avatar");
    const { EXPRESSIONS, withExpression } = await import("../src/lib/expressions");
    for (const f of ["human", "ai", "tool"] as const) {
      for (const e of EXPRESSIONS) {
        const out = withExpression(f, defaultState(), e)[f];
        for (const [k, v] of Object.entries(out)) if (schema[f][k]) expect(schema[f][k], `${f}.${k}=${v} for ${e}`).toContain(v);
      }
    }
  });

  it("sets the face, keeps the rest, and lets explicit options win", () => {
    const made = body(call("create_avatar", { family: "human", seed: "x", expression: "surprised", options: { mouth: "smile" } }));
    expect(made.options.eyes).toBe("big");
    expect(made.options.mouth).toBe("smile");
    const base = body(call("create_avatar", { family: "human", seed: "x" }));
    expect(made.options.hair).toBe(base.options.hair);
    expect(call("create_avatar", { family: "human", expression: "nope" }).result.isError).toBe(true);
  });

  it("gives a code per mood and a sheet", () => {
    const code = body(call("create_avatar", { family: "ai", seed: "y" })).code;
    const r = body(call("avatar_expressions", { code, expressions: ["happy", "wink", "sad"] }));
    expect(r.expressions.map((e: any) => e.expression)).toEqual(["happy", "wink", "sad"]);
    expect(new Set(r.expressions.map((e: any) => e.code)).size).toBe(3);
    expect(r.sheetUrl).toContain("/sheet/");
    expect(body(call("avatar_expressions", { code })).expressions).toHaveLength(10);
    expect(body(call("avatar_expressions", { code, expressions: ["happy", "happy", "wink"] })).expressions).toHaveLength(2);
    expect(call("avatar_expressions", { code, expressions: Array(500).fill("happy") }).result.isError).toBe(true);
  });
});

describe("occasions", () => {
  it("every look uses values that exist in its family", async () => {
    const { schema, defaultState } = await import("../src/lib/avatar");
    const { OCCASION_NAMES, withOccasion } = await import("../src/lib/occasions");
    for (const f of ["human", "ai", "tool"] as const) {
      for (const o of OCCASION_NAMES) {
        for (let i = 0; i < 40; i++) {
          const out = withOccasion(f, defaultState(), o, `s${i}`)[f];
          for (const [k, v] of Object.entries(out)) if (schema[f][k]) expect(schema[f][k], `${f}.${k}=${v} for ${o}`).toContain(v);
        }
      }
    }
  });

  it("dresses an avatar for christmas, repeatably, and explicit options win", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const o = body(call("create_avatar", { family: "human", seed: `c${i}`, occasion: "christmas" })).options;
      seen.add(o.accessory);
      expect(["santaHat", "elfHat", "antlers", "snowflakes", "holly"]).toContain(o.accessory);
      if (o.accessory === "santaHat") expect(o.mouth).toBe("santaBeard");
      if (o.accessory === "antlers") expect(o.nose).toBe("rudolph");
    }
    expect(seen.size).toBeGreaterThan(2);
    const a = body(call("create_avatar", { family: "human", seed: "r", occasion: "christmas" }));
    expect(body(call("create_avatar", { family: "human", seed: "r", occasion: "christmas" })).code).toBe(a.code);
    expect(body(call("create_avatar", { family: "human", seed: "r", occasion: "christmas", options: { accessory: "none" } })).options.accessory).toBe("none");
    expect(call("create_avatar", { family: "human", occasion: "easter" }).result.isError).toBe(true);
  });

  it("works for ai and tool avatars and on the other tools", () => {
    for (const f of ["ai", "tool"]) {
      const o = body(call("create_avatar", { family: f, seed: "z", occasion: "christmas" })).options;
      expect([o.top, o.extra].some((v) => ["santaHat", "antlers", "snow", "holly"].includes(v))).toBe(true);
    }
    const v = body(call("avatar_variants", { family: "human", count: 6, seed: "v", occasion: "christmas" }));
    expect(v.avatars).toHaveLength(6);
    expect(body(call("random_avatar", { family: "ai", seed: "q", occasion: "christmas" })).code).toBeTruthy();
    const sheet = body(call("team_sheet", { family: "human", count: 4, seed: "t", occasion: "christmas" }));
    expect(sheet.codes).toHaveLength(4);
    const edited = body(call("edit_avatar", { code: body(call("create_avatar", { family: "human", seed: "e" })).code, occasion: "christmas" }));
    expect(["santaHat", "elfHat", "antlers", "snowflakes", "holly"]).toContain(edited.options.accessory);
  });
});

describe("occasion switching", () => {
  it("clears the parts of the previous occasion", async () => {
    const { defaultState } = await import("../src/lib/avatar");
    const { withOccasion } = await import("../src/lib/occasions");
    const xmas = { ...defaultState(), human: { ...defaultState().human, accessory: "santaHat", mouth: "santaBeard" } };
    const out = withOccasion("human", xmas, "graduation", "s").human;
    expect(out.accessory).toBe("gradCap");
    expect(out.mouth).toBe("none");
  });
});
