import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BGS,
  cropOf,
  decode,
  defaultState,
  downloadPng,
  downloadSvg,
  encode,
  familyLabel,
  label,
  partSvg,
  previewSvg,
  randomOf,
  schema,
  shuffle,
  svgOf,
  tileSvg,
  type AvatarState,
  type Family,
} from "../lib/avatar";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>) => ({ face: typeof s.face === "string" ? s.face : undefined }),
  component: Koh,
});

const FAMILIES: Family[] = ["human", "ai", "tool"];
const BG_KEY = "background";
const CHECKER = "repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/14px 14px";
const bgFill = (v: string) => (v === "transparent" ? CHECKER : v);

type Snap = { state: AvatarState; bg: string };
type History = { past: Snap[]; present: Snap; future: Snap[] };

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const SHUFFLE = "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5";
const UNDO = "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3";
const REDO = "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3";

function Koh() {
  const { face } = Route.useSearch();
  const [init] = useState(() => decode(face));
  const [family, setFamily] = useState<Family>(init?.family ?? "human");
  const [cat, setCat] = useState<string>(Object.keys(schema[init?.family ?? "human"])[0]);
  const [hist, setHist] = useState<History>({
    past: [],
    present: { state: init?.state ?? defaultState(), bg: init?.bg ?? "transparent" },
    future: [],
  });
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const { state, bg } = hist.present;

  const code = encode(family, state, bg);
  useEffect(() => {
    history.replaceState(null, "", `?face=${code}`);
  }, [code]);

  const commit = (next: Snap) =>
    setHist((h) => ({ past: [...h.past, h.present].slice(-100), present: next, future: [] }));
  const set = (k: string, v: string) =>
    k === BG_KEY ? commit({ state, bg: v }) : commit({ state: { ...state, [family]: { ...state[family], [k]: v } }, bg });
  const undo = () =>
    setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] } : h));
  const redo = () =>
    setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));

  const keys = [...Object.keys(schema[family]), BG_KEY];
  const options = cat === BG_KEY ? BGS : schema[family][cat];
  const current = cat === BG_KEY ? bg : state[family][cat];

  const pickFamily = (f: Family) => {
    setFamily(f);
    setCat(Object.keys(schema[f])[0]);
  };
  const shuffleCategory = () => set(cat, cat === BG_KEY ? BGS[Math.floor(Math.random() * BGS.length)] : randomOf(family, cat));
  const shuffleAll = () => commit({ state: shuffle(Math.random().toString(36).slice(2, 9)), bg });
  const reset = () => commit({ state: defaultState(), bg: "transparent" });

  const exportSvg = (f: Family | "trio") => svgOf(f, state, bg);
  const copyLink = async () => {
    await navigator.clipboard.writeText(`${location.origin}/?face=${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="app">
      <nav className="rail">
        <div className="logo">koh</div>
        <div className="family">
          {FAMILIES.map((f) => (
            <button key={f} className={family === f ? "on" : ""} onClick={() => pickFamily(f)}>
              {familyLabel(f)}
            </button>
          ))}
        </div>
        {keys.map((k) => (
          <button key={k} className={"cat" + (cat === k ? " on" : "")} onClick={() => setCat(k)}>
            <span
              className="ico"
              dangerouslySetInnerHTML={{
                __html:
                  k === BG_KEY
                    ? `<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.2" fill="${bg === "transparent" ? "#ddd" : bg}" stroke="#14102e" stroke-width=".8"/></svg>`
                    : partSvg(family, state, cropOf(family, k)),
              }}
            />
            {label(k)}
          </button>
        ))}
      </nav>

      <section className="panel">
        <header>
          <h2>{label(cat)}</h2>
          <button className="icon-btn" title={`Shuffle ${label(cat)}`} onClick={shuffleCategory}>
            <Icon d={SHUFFLE} />
          </button>
        </header>
        <div className="grid">
          {options.map((v) => (
            <button
              key={v}
              title={v}
              aria-label={v}
              className={"tile" + (cat === BG_KEY ? " bg" : "") + (current === v ? " on" : "")}
              onClick={() => set(cat, v)}
              {...(cat === BG_KEY
                ? { children: <i style={{ background: bgFill(v) }} /> }
                : { dangerouslySetInnerHTML: { __html: tileSvg(family, cat, v, state) } })}
            />
          ))}
        </div>
      </section>

      <main className="stage">
        <div className="save">
          <button className="btn primary" onClick={() => setMenu((m) => !m)}>
            Save ›
          </button>
          {menu && (
            <div className="menu" onClick={() => setMenu(false)}>
              <button onClick={() => downloadPng(family, exportSvg(family))}>Download PNG</button>
              <button onClick={() => downloadSvg(family, exportSvg(family))}>Download SVG</button>
              <button onClick={() => downloadPng("trio", exportSvg("trio"))}>Download trio PNG</button>
              <button onClick={copyLink}>{copied ? "Copied" : "Copy link"}</button>
            </div>
          )}
        </div>
        <div className="circle">
          <div className="disc" style={{ background: bg === "transparent" ? "#fff" : bg }} />
          <div className="art" dangerouslySetInnerHTML={{ __html: previewSvg(family, state) }} />
        </div>
        <div className="actions">
          <button className="btn round" title="Shuffle all" onClick={shuffleAll}>
            <Icon d={SHUFFLE} />
          </button>
          <button className="btn primary" onClick={reset}>
            + New portrait
          </button>
        </div>
        <div className="history">
          <button className="icon-btn" title="Undo" disabled={!hist.past.length} onClick={undo}>
            <Icon d={UNDO} />
          </button>
          <button className="icon-btn" title="Redo" disabled={!hist.future.length} onClick={redo}>
            <Icon d={REDO} />
          </button>
        </div>
      </main>
    </div>
  );
}
