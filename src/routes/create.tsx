import { Link, createFileRoute } from "@tanstack/react-router";
import { offered } from "../lib/parts";
import { useEffect, useRef, useState } from "react";
import { A6nMark } from "../components/brand";
import { EXPRESSIONS, withExpression } from "../lib/expressions";
import { OCCASION_NAMES, withOccasion } from "../lib/occasions";
import { ICONS } from "../lib/icons";
import {
  ART_VERSION,
  animatedSvg,
  BGS,
  HAIR_TAGS,
  bgCss,
  decode,
  defaultState,
  PNG_SIZES,
  downloadPng,
  downloadSvg,
  encode,
  isHex,
  takesColor,
  label,
  previewSvg,
  randomOf,
  schema,
  shuffle,
  svgOf,
  tileSvg,
  type AvatarState,
  type Family,
  type HairTag,
} from "../lib/avatar";
import { ORIGIN } from "../lib/site";

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>) => ({ face: typeof s.face === "string" ? s.face : undefined }),
  head: ({ match }) => {
    const face = match.search.face;
    if (!face || !decode(face)) return {};
    const image = `${ORIGIN}/og/${face}.png?v=${ART_VERSION}`;
    const title = "An avatar made with Personas by a6n";
    return {
      meta: [
        { title },
        { property: "og:title", content: title },
        { property: "og:description", content: "Open it in the editor and make it yours." },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image },
      ],
    };
  },
  component: Koh,
});

const FAMILIES: { id: Family; name: string }[] = [
  { id: "human", name: "Face" },
  { id: "ai", name: "AI" },
  { id: "tool", name: "Tool" },
];
const HIDDEN_KEYS = new Set(["hairFill"]);
const TAGS: HairTag[] = ["short", "long", "covered"];
const FILL_PREVIEW: Record<string, string> = {
  black: "#16121f",
  grey: "#8d8c96",
  white: "#fff",
};

const PICKER_START: Record<Family, string> = { human: "#b99cff", ai: "#b99cff", tool: "#f2b632" };

const BG = "__bg";
const MOOD = "__mood";
const OCC = "__occasion";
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
  const [tag, setTag] = useState<HairTag | null>(null);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [occN, setOccN] = useState(0);
  const { state, bg } = hist.present;

  const code = encode(family, state, bg);
  useEffect(() => {
    history.replaceState(null, "", `?face=${code}`);
  }, [code]);

  const commit = (next: Snap) =>
    setHist((h) => ({ past: [...h.past, h.present].slice(-100), present: next, future: [] }));
  const lastColor = useRef({ k: "", t: 0 });
  // The native picker fires on every drag step; fold a burst into one undo step.
  const fold = (id: string, next: Snap) => {
    const quick = lastColor.current.k === id && Date.now() - lastColor.current.t < 900;
    lastColor.current = { k: id, t: Date.now() };
    if (quick) setHist((h) => ({ ...h, present: next }));
    else commit(next);
  };
  const setColor = (k: string, v: string) => fold(`${family}.${k}`, { state: { ...state, [family]: { ...state[family], [k]: v } }, bg });
  const setBg = (v: string) => fold("bg", { state, bg: v });
  const set = (k: string, v: string) => commit({ state: { ...state, [family]: { ...state[family], [k]: v } }, bg });
  const undo = () =>
    setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] } : h));
  const redo = () =>
    setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));

  const isBg = cat === BG;
  const isMood = cat === MOOD;
  const isOcc = cat === OCC;
  const plain = !isBg && !isMood && !isOcc;
  const keys = Object.keys(schema[family]).filter((k) => family !== "human" || !HIDDEN_KEYS.has(k));
  const isHair = family === "human" && cat === "hair";
  const pickFamily = (f: Family) => {
    setFamily(f);
    setCat(Object.keys(schema[f])[0]);
    setTag(null);
  };
  const options = offered(family, cat, schema[family][cat] ?? []).filter((v) => !isHair || !tag || v === "none" || HAIR_TAGS[v] === tag);
  const current = state[family][cat];
  const swatch = (v: string) => (isHex(v) ? v : FILL_PREVIEW[v] ?? v);

  const shuffleCategory = () => set(cat, randomOf(family, cat));
  const shuffleAll = () => commit({ state: shuffle(Math.random().toString(36).slice(2, 9)), bg });
  const reset = () => commit({ state: defaultState(), bg: "transparent" });

  const exportSvg = (f: Family) => svgOf(f, state, bg);
  const copyLink = async () => {
    await navigator.clipboard.writeText(`${location.origin}/create?face=${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="app">
      <nav className="rail">
        <Link to="/" className="brand" aria-label="a6n koh home">
          <A6nMark size={26} />
          <span className="brand-name">a6n</span>
          <span className="brand-sep" />
          <span className="brand-product">koh</span>
        </Link>
        <div className="family" role="tablist">
          {FAMILIES.map((f) => (
            <button key={f.id} role="tab" aria-selected={family === f.id} className={family === f.id ? "on" : ""} onClick={() => pickFamily(f.id)}>
              {f.name}
            </button>
          ))}
        </div>
        {keys.map((k) => (
          <button key={k} className={"cat" + (cat === k ? " on" : "")} onClick={() => setCat(k)}>
            <span className="ico" dangerouslySetInnerHTML={{ __html: ICONS[k] ?? "" }} />
            {takesColor(family, k) && isHex(state[family][k]) ? <i className="swatch" style={{ background: state[family][k] }} /> : null}
            {label(k)}
          </button>
        ))}
        <button className={"cat" + (isMood ? " on" : "")} onClick={() => setCat(MOOD)}>
          <span className="ico">☺</span>
          Expression
        </button>
        {family !== "ai" && (
          <button className={"cat" + (isOcc ? " on" : "")} onClick={() => setCat(OCC)}>
            <span className="ico">❄</span>
            Occasion
          </button>
        )}
        <button className={"cat" + (isBg ? " on" : "")} onClick={() => setCat(BG)}>
          <span className="ico bgico" style={{ background: bgCss(bg) }} />
          Background
        </button>
      </nav>

      <section className="panel">
        <header>
          <h2>{isBg ? "Background" : isMood ? "Expression" : isOcc ? "Occasion" : label(cat)}</h2>
          {plain && (
            <button className="icon-btn" title={`Shuffle ${label(cat)}`} onClick={shuffleCategory}>
              <Icon d={SHUFFLE} />
            </button>
          )}
        </header>
        {isHair && (
          <>
            <div className="fills">
              {schema.human.hairFill.map((f) => (
                <button
                  key={f}
                  title={f}
                  aria-label={`${f} hair`}
                  className={"fill" + (state.human.hairFill === f ? " on" : "")}
                  style={{ background: swatch(f) }}
                  onClick={() => set("hairFill", f)}
                />
              ))}
            </div>
            <label className="picker">
              <input type="color" value={isHex(state.human.hairFill) ? state.human.hairFill : "#5a3a22"} onChange={(e) => setColor("hairFill", e.target.value)} />
              <span>{isHex(state.human.hairFill) ? state.human.hairFill : "Hair colour"}</span>
            </label>
            <div className="chips">
              {TAGS.map((t) => (
                <button key={t} className={"chip" + (tag === t ? " on" : "")} onClick={() => setTag(tag === t ? null : t)}>
                  {label(t)}
                </button>
              ))}
            </div>
          </>
        )}
        {isBg && (
          <>
            <label className="picker">
              <input type="color" value={isHex(bg) ? bg : "#e6e0ff"} onChange={(e) => setBg(e.target.value)} />
              <span>{isHex(bg) ? bg : "Pick any colour"}</span>
            </label>
            <div className="bgs">
              {BGS.map((b) => (
                <button key={b} title={b} aria-label={`${b} background`} className={"bgdot" + (b === "transparent" ? " none" : "") + (bg === b ? " on" : "")} style={b === "transparent" ? undefined : { background: bgCss(b) }} onClick={() => commit({ state, bg: b })} />
              ))}
            </div>
          </>
        )}
        {isMood && (
          <div className="grid">
            {EXPRESSIONS.map((e) => (
              <button key={e} title={e} aria-label={e} className="tile" onClick={() => commit({ state: withExpression(family, state, e), bg })} dangerouslySetInnerHTML={{ __html: previewSvg(family, withExpression(family, state, e)) }} />
            ))}
          </div>
        )}
        {isOcc && (
          <div className="grid">
            {OCCASION_NAMES.map((o) => {
              const next = withOccasion(family, state, o, `${occN}`);
              const name = o.replace("-", " ");
              return <button key={o} title={name} aria-label={name} className="tile" onClick={() => { commit({ state: next, bg }); setOccN(occN + 1); }} dangerouslySetInnerHTML={{ __html: previewSvg(family, next) }} />;
            })}
          </div>
        )}
        {plain && takesColor(family, cat) && (
          <label className="picker">
            <input type="color" value={isHex(current) ? current : PICKER_START[family]} onChange={(e) => setColor(cat, e.target.value)} />
            <span>{isHex(current) ? current : "Pick any colour"}</span>
          </label>
        )}
        {plain && <div className="grid">
          {options.map((v) => (
            <button
              key={v}
              title={v}
              aria-label={v}
              className={"tile" + (v === "none" ? " none" : "") + (current === v ? " on" : "")}
              onClick={() => set(cat, v)}
              {...(v === "none" ? { children: "None" } : { dangerouslySetInnerHTML: { __html: tileSvg(family, cat, v, state) } })}
            />
          ))}
        </div>}
      </section>

      <main className="stage">
        <Link to="/" className="close-btn" aria-label="Close editor" title="Close">
          ×
        </Link>
        <div className="save">
          <button className="btn primary" onClick={() => setMenu((m) => !m)}>
            Save ›
          </button>
          {menu && (
            <div className="menu" onClick={() => setMenu(false)}>
              <div className="menu-label">PNG</div>
              <div className="sizes">
                {PNG_SIZES.map((n) => (
                  <button key={n} onClick={() => downloadPng(family, exportSvg(family), n)}>
                    {n}
                  </button>
                ))}
              </div>
              <button onClick={() => downloadSvg(family, exportSvg(family))}>Download SVG</button>
              <button onClick={() => downloadSvg(family, animatedSvg(family, state, bg))}>Download animated SVG</button>
              <a href={`/kit/${code}.zip`} download>
                Download brand kit (.zip)
              </a>
              <button onClick={copyLink}>{copied ? "Copied" : "Copy link"}</button>
            </div>
          )}
        </div>
        <div className="circle">
          <div className="disc" style={{ background: bgCss(bg) }} />
          <div className="art" dangerouslySetInnerHTML={{ __html: previewSvg(family, state) }} />
        </div>
        <div className="actions">
          <button className="btn round" title="Shuffle all" aria-label="Shuffle all" onClick={shuffleAll}>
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
