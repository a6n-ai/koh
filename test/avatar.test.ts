import { describe, expect, it } from "vitest";
import { aiSVG } from "../src/lib/parts";
import { BGS, decode, defaultState, encode, schema, shuffle, svgOf, type Family } from "../src/lib/avatar";

describe("shuffle", () => {
  it("is deterministic", () => {
    expect(shuffle("koh")).toEqual(shuffle("koh"));
  });
});

describe("schema", () => {
  it("every key fits one base-62 character", () => {
    for (const f of Object.keys(schema) as Family[]) {
      for (const [k, opts] of Object.entries(schema[f])) {
        expect(opts.length, `${f}.${k}`).toBeLessThanOrEqual(62);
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
    s.ai.fill = "#123abc";
    s.ai.accent = "#fedcba";
    s.tool.accent = "#0a0b0c";
    const code = encode("ai", s, "transparent");
    expect(code).toContain(".123abcfedcba0a0b0c");
    const back = decode(code)!;
    expect([back.state.ai.fill, back.state.ai.accent, back.state.tool.accent]).toEqual(["#123abc", "#fedcba", "#0a0b0c"]);
  });

  it("keeps codes without custom colours unchanged and rejects broken ones", () => {
    expect(encode("ai", defaultState(), "transparent")).not.toContain(".");
    const s = defaultState();
    s.ai.accent = "#123abc";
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

describe("ai nose", () => {
  it("draws a nose that moves with the choice and sits between eyes and mouth", () => {
    const base = { ...defaultState().ai, eyes: "dot", mouth: "smile" };
    expect(aiSVG({ ...base, nose: "none" })).not.toBe(aiSVG({ ...base, nose: "button" }));
    expect(schema.ai.nose).toContain("snout");
  });

  it("never leaves the nose empty when an AI avatar is shuffled", () => {
    for (let i = 0; i < 40; i++) expect(shuffle(`n${i}`).ai.nose).not.toBe("none");
  });

  it("still reads a code made before the nose existed, with no nose", () => {
    const s = shuffle("old");
    s.ai.nose = "snout";
    const code = encode("ai", s, "transparent");
    const full = decode(code)!;
    expect(full.state.ai.nose).toBe("snout");
    const back = decode(code.slice(0, code.length - 4))!;
    expect(back.state.ai.nose).toBe("none");
    expect(back.state.ai.eyes).toBe(s.ai.eyes);
    expect(back.state.tool).toEqual({ ...s.tool, pose: "none" });
  });

  it("reads a code made after the nose but before the head pose, with an upright head", () => {
    const s = shuffle("mid");
    s.ai.nose = "snout";
    const code = encode("ai", s, "transparent");
    const back = decode(code.slice(0, code.length - 3))!;
    expect(back.state.ai.nose).toBe("snout");
    expect(back.state.human.pose).toBe("none");
    expect(decode(code.slice(0, code.length - 5))).toBeNull();
  });

  it("gives a shuffled avatar a head pose, and a turn slides the features", async () => {
    for (let i = 0; i < 20; i++) for (const f of ["human", "ai", "tool"] as const) expect(shuffle(`p${i}`)[f].pose).not.toBe("none");
    const { humanLayers, DEFAULT_HUMAN } = await import("../src/lib/human");
    const base = { ...DEFAULT_HUMAN, eyes: "dot", nose: "button" };
    expect(humanLayers(base).nose.startsWith(`<g transform="translate(258 334)`)).toBe(true);
    expect(humanLayers({ ...base, pose: "turnRight" }).nose.startsWith(`<g transform="translate(21.0 0)">`)).toBe(true);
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
      s[f].eyes = "dot";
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
      s[f].eyes = "dot";
      expect(bare(animatedSvg(f, s, "transparent"))).toBe(bare(svgOf(f, s, "transparent")));
    }
  });
});
