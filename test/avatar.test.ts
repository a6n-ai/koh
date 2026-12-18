import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultState, shuffle, svgOf } from "../src/lib/avatar";

// The original script is evaluated with a stub DOM so its output is the reference for the port.
function original(seed: string | null, mode: string) {
  const html = readFileSync(process.env.KOH_ORIGINAL!, "utf8");
  const js = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
  const el = () => ({ style: {}, append() {}, set innerHTML(_: string) {}, set textContent(_: string) {}, set onclick(_: unknown) {} });
  const body = `const document={getElementById:()=>({...${el.toString()}(),value:''}),createElement:()=>${el.toString()}()};
${js.replace(/render\(\);\s*$/, "")}
mode=${JSON.stringify(mode)};${seed ? `shuffle(${JSON.stringify(seed)});` : ""}return currentSVG();`;
  return new Function(body.replace(/function render\(\)\{[\s\S]*?renderBgs\(\)\}/, "function render(){}"))() as string;
}

describe.skipIf(!process.env.KOH_ORIGINAL)("port matches Muse's original", () => {
  for (const mode of ["trio", "human", "ai", "tool"] as const) {
    for (const seed of [null, "a6n", "koh", "x1y2z3"]) {
      it(`${mode} ${seed ?? "default"}`, () => {
        const state = seed ? shuffle(seed) : defaultState();
        expect(svgOf(mode, state, "transparent")).toBe(original(seed, mode));
      });
    }
  }
});

describe("shuffle", () => {
  it("is deterministic and keeps AI and tool colours apart", () => {
    expect(shuffle("koh")).toEqual(shuffle("koh"));
    for (let i = 0; i < 200; i++) {
      const s = shuffle(`s${i}`);
      expect(s.ai.color).not.toBe(s.tool.color);
    }
  });
});
