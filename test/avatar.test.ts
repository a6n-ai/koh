import { describe, expect, it } from "vitest";
import { BGS, decode, defaultState, encode, schema, shuffle, svgOf, type Family } from "../src/lib/avatar";

describe("shuffle", () => {
  it("is deterministic", () => {
    expect(shuffle("koh")).toEqual(shuffle("koh"));
  });
});

describe("schema", () => {
  it("every key fits one base-62 character, hair with its page", () => {
    for (const f of Object.keys(schema) as Family[]) {
      for (const [k, opts] of Object.entries(schema[f])) {
        expect(opts.length, `${f}.${k}`).toBeLessThanOrEqual(f === "human" && k === "hair" ? 62 * 62 : 62);
        expect(new Set(opts).size, `${f}.${k} duplicates`).toBe(opts.length);
      }
    }
  });

  it("every default is a valid option", () => {
    const d = defaultState();
    for (const f of Object.keys(schema) as Family[]) for (const k of Object.keys(schema[f])) expect(schema[f][k]).toContain(d[f][k]);
  });
});

describe("share code", () => {
  it("round-trips family, background and every option", () => {
    for (let i = 0; i < 100; i++) {
      const state = shuffle(`c${i}`);
      const family = (["human", "ai", "tool"] as const)[i % 3];
      const bg = BGS[i % BGS.length];
      expect(decode(encode(family, state, bg))).toEqual({ family, state, bg });
    }
  });

  it("rejects bad codes", () => {
    expect(decode(undefined)).toBeNull();
    expect(decode("nope")).toBeNull();
    expect(decode("z0" + "0".repeat(40))).toBeNull();
  });
});

describe("svg", () => {
  it("renders every mode for a shuffled state", () => {
    const s = shuffle("x");
    for (const m of ["trio", "human", "ai", "tool"] as const) expect(svgOf(m, s, "transparent")).toContain("<svg");
  });
});

describe("custom colours", () => {
  it("round-trips a picked colour through the share code", () => {
    const s = defaultState();
    s.ai.fill = "#fedcba";
    s.tool.accent = "#0a0b0c";
    const code = encode("ai", s, "transparent");
    expect(code).toContain(".fedcba0a0b0c");
    const back = decode(code)!;
    expect([back.state.ai.fill, back.state.tool.accent]).toEqual(["#fedcba", "#0a0b0c"]);
  });

  it("keeps codes without custom colours unchanged and rejects broken ones", () => {
    expect(encode("ai", defaultState(), "transparent")).not.toContain(".");
    const s = defaultState();
    s.ai.fill = "#123abc";
    const code = encode("ai", s, "transparent");
    expect(decode(code.slice(0, -2))).toBeNull();
    expect(decode(`${code}ff`)).toBeNull();
    expect(decode(code.replace("123abc", "12zzbc"))).toBeNull();
  });
});

describe("skin, hair and background colours", () => {
  it("round-trips picked skin, hair and background colours", () => {
    const s = defaultState();
    s.human.skin = "#c08457";
    s.human.hairFill = "#223344";
    const code = encode("human", s, "#aabbcc");
    expect(code).toContain(".aabbcc");
    const back = decode(code)!;
    expect([back.bg, back.state.human.skin, back.state.human.hairFill]).toEqual(["#aabbcc", "#c08457", "#223344"]);
  });

  it("keeps preset and gradient backgrounds as one character", () => {
    for (const bg of ["transparent", "#3a1fc4", "grad3"]) {
      const code = encode("ai", defaultState(), bg);
      expect(code).not.toContain(".");
      expect(decode(code)!.bg).toBe(bg);
    }
  });

  it("draws the picked colours", () => {
    const s = defaultState();
    s.human.skin = "#c08457";
    s.human.hair = "bob";
    s.human.hairFill = "#223344";
    const svg = svgOf("human", s, "#aabbcc");
    expect(svg).toContain('fill="#c08457"');
    expect(svg).toContain('fill="#223344"');
    expect(svg).toContain('fill="#aabbcc"');
    expect(svgOf("human", s, "grad2")).toContain("url(#kg2)");
  });
});

describe("zip", () => {
  it("writes a readable stored archive", async () => {
    const { zip, crc32 } = await import("../src/lib/zip");
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const out = zip([{ name: "a.txt", data: new TextEncoder().encode("hello") }, { name: "d/b.bin", data: new Uint8Array([1, 2, 3]) }]);
    const v = new DataView(out.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint16(out.length - 22 + 10, true)).toBe(2);
  });
});

describe("animated svg", () => {
  it("wraps the eyes and the whole figure so CSS can move them, for every family", async () => {
    const { animatedSvg } = await import("../src/lib/avatar");
    for (const f of ["human", "ai", "tool"] as const) {
      const s = shuffle(`anim-${f}`);
      s[f].eyes = f === "ai" ? "dots" : "dot";
      const svg = animatedSvg(f, s, "transparent");
      expect(svg).toContain('class="bob"');
      expect(svg).toContain('class="blink"');
      expect(svg).toContain("prefers-reduced-motion");
      expect(svg.replace(/<style>.*?<\/style>/, "").replace(/ ?class="(bob|blink)"/g, "")).toContain("<svg");
    }
  });

  it("draws the same art as the still svg once the groups and motion are removed", async () => {
    const { animatedSvg } = await import("../src/lib/avatar");
    const bare = (v: string) => v.replace(/<style>.*?<\/style>/, "").replace(/<\/?g[^>]*>/g, "");
    for (const f of ["human", "ai", "tool"] as const) {
      const s = shuffle(`same-${f}`);
      s[f].eyes = f === "ai" ? "dots" : "dot";
      expect(bare(animatedSvg(f, s, "transparent"))).toBe(bare(svgOf(f, s, "transparent")));
    }
  });
});

describe("hair past the 62nd option", () => {
  it("round-trips through a share code and leaves earlier codes unchanged", () => {
    const state = defaultState();
    for (const hair of schema.human.hair) {
      state.human.hair = hair;
      expect(decode(encode("human", state, "transparent"))?.state.human.hair).toBe(hair);
    }
    state.human.hair = "pixieL";
    const old = encode("human", state, "transparent");
    state.human.hair = "curtains";
    expect(encode("human", state, "transparent")).toHaveLength(old.length);
  });
});

describe("codes shared before the gaze shapes and hair pages", () => {
  it("still decode to what they drew", () => {
    const ai = decode("a01000000Z00112000071000000000")!.state.ai;
    expect([ai.shape, ai.eyes]).toEqual(["circle", "big"]);
    expect(decode("h01000000Z00112000071000000000")!.state.human.hair).toBe("pixieL");
  });
});

describe("old codes with a custom colour in a removed category", () => {
  it("still decode, with later colours intact", () => {
    for (const code of ['h010000000002100000-1-00000000.123abc0a0b0c', 't010000000002100000-1-00000000.123abc0a0b0c']) expect(decode(code)?.state.tool.accent).toBe("#0a0b0c");
  });
});
