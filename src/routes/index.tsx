import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  BGS,
  defaultState,
  downloadPng,
  downloadSvg,
  familyLabel,
  label,
  schema,
  shuffle,
  svgOf,
  type AvatarState,
  type Family,
  type Mode,
} from "../lib/avatar";

export const Route = createFileRoute("/")({ component: Koh });

const MODES: Mode[] = ["trio", "human", "ai", "tool"];
const CHECKER = "repeating-conic-gradient(#f0ede6 0 25%,#fff 0 50%) 0 0/28px 28px";
const CHECKER_SMALL = "repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/12px 12px";

function Koh() {
  const [mode, setMode] = useState<Mode>("trio");
  const [state, setState] = useState<AvatarState>(defaultState);
  const [bg, setBg] = useState("transparent");
  const [seed, setSeed] = useState("a6n");
  const [copied, setCopied] = useState(false);

  const svg = svgOf(mode, state, bg);
  const families: Family[] = mode === "trio" ? ["human", "ai", "tool"] : [mode];
  const set = (f: Family, k: string, v: string) => setState((s) => ({ ...s, [f]: { ...s[f], [k]: v } }));

  const copyConfig = async () => {
    await navigator.clipboard.writeText(JSON.stringify({ mode, bg, state }, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <>
      <header>
        <div className="logo">
          koh<span>face changer — human, AI and tool avatars</span>
        </div>
        <small>human · AI · tool</small>
      </header>
      <main>
        <section className="stage">
          <div
            id="preview"
            style={{ aspectRatio: mode === "trio" ? "3/1" : "1", background: bg === "transparent" ? CHECKER : bg }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <div className="row">
            <button
              className="btn lime"
              onClick={() => {
                const s = Math.random().toString(36).slice(2, 9);
                setSeed(s);
                setState(shuffle(s));
              }}
            >
              ↻ Shuffle
            </button>
            <button className="btn primary" onClick={() => downloadPng(mode, svg)}>
              Download PNG
            </button>
            <button className="btn" onClick={() => downloadSvg(mode, svg)}>
              Download SVG
            </button>
            <button className="btn" onClick={copyConfig}>
              {copied ? "Copied" : "Copy config"}
            </button>
          </div>
          <small>
            {mode === "trio" ? "human + AI + tool · export 1536×512" : "single avatar · export 1024×1024"}
          </small>
        </section>
        <aside className="panel">
          <div className="tabs">
            {MODES.map((m) => (
              <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
                {familyLabel(m)}
              </button>
            ))}
          </div>
          <div>
            {families.map((f) => (
              <div key={f}>
                <h3>{familyLabel(f)}</h3>
                {Object.entries(schema[f]).map(([k, options]) => (
                  <div key={k}>
                    <label>{label(k)}</label>
                    {options[0].startsWith("#") ? (
                      <div className="swatches">
                        {options.map((v) => (
                          <button
                            key={v}
                            className={"sw" + (state[f][k] === v ? " on" : "")}
                            style={{ background: v }}
                            title={v}
                            onClick={() => set(f, k, v)}
                          />
                        ))}
                      </div>
                    ) : (
                      <select value={state[f][k]} onChange={(e) => set(f, k, e.target.value)}>
                        {options.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <label>Seed</label>
          <div className="seed">
            <input type="text" value={seed} onChange={(e) => setSeed(e.target.value)} />
            <button className="btn" onClick={() => setState(shuffle(seed || "a6n"))}>
              Apply
            </button>
          </div>
          <label>Background</label>
          <div className="swatches">
            {BGS.map((v) => (
              <button
                key={v}
                className={"sw" + (bg === v ? " on" : "")}
                title={v}
                style={{ background: v === "transparent" ? CHECKER_SMALL : v }}
                onClick={() => setBg(v)}
              />
            ))}
          </div>
          <p>
            <small>
              Halftone black-and-white humans, vibrant AI shapes with a slash nose and sticker, white tool objects on a
              vibrant circle. Trio mode exports the human + AI + tool row.
            </small>
          </p>
        </aside>
      </main>
    </>
  );
}
