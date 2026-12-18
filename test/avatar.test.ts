import { describe, expect, it } from "vitest";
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
