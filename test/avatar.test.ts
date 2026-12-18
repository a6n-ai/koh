import { describe, expect, it } from "vitest";
import { BGS, decode, defaultState, encode, schema, shuffle, svgOf, type Family } from "../src/lib/avatar";

describe("shuffle", () => {
  it("is deterministic and keeps AI and tool colours apart", () => {
    expect(shuffle("koh")).toEqual(shuffle("koh"));
    for (let i = 0; i < 200; i++) {
      const s = shuffle(`s${i}`);
      expect(s.ai.color).not.toBe(s.tool.color);
    }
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
