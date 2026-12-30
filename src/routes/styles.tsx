import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { A6nMark, Icon, REDO, UNDO } from "../components/brand";
import { STYLE_IDS, draw, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/dicebear";

export const Route = createFileRoute("/styles")({
  head: () => ({ meta: [{ title: "More avatar styles - koh" }] }),
  component: Styles,
});

const label = (k: string) => k.replace(/Color$/, " colour").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
// Data URIs keep each thumbnail's SVG ids apart.
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const randomSeed = () => Math.random().toString(36).slice(2, 10);

function Styles() {
  const [id, setId] = useState<StyleId>("lorelei");
  const [hist, setHist] = useState<{ past: Picks[]; now: Picks; future: Picks[] }>({ past: [], now: { seed: "koh" }, future: [] });
  const [style, setStyle] = useState<Loaded | null>(null);
  const [tab, setTab] = useState("");
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const picks = hist.now;
  const commit = (now: Picks) => setHist((h) => ({ past: [...h.past, h.now].slice(-50), now, future: [] }));
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));

  useEffect(() => {
    const { style: from, ...rest } = Object.fromEntries(new URLSearchParams(location.search));
    if (from && isStyle(from)) setId(from);
    if (Object.keys(rest).length) setHist({ past: [], now: rest, future: [] });
  }, []);

  useEffect(() => {
    let live = true;
    setStyle(null);
    loadStyle(id).then((s) => {
      if (!live) return;
      setStyle(s);
      setTab(s.parts[0]?.key ?? s.colors[0].key);
    });
    return () => {
      live = false;
    };
  }, [id]);

  const query = new URLSearchParams(picks).toString();
  useEffect(() => {
    history.replaceState(null, "", `?style=${id}&${query}`);
  }, [id, query]);

  const set = (k: string, v: string) => commit({ ...picks, [k]: v });
  const part = style?.parts.find((p) => p.key === tab);
  const color = style?.colors.find((c) => c.key === tab);
  const pickStyle = (next: StyleId) => {
    setId(next);
    setHist({ past: [], now: { seed: picks.seed ?? "koh" }, future: [] });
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
        <select className="style-select" aria-label="Avatar style" value={id} onChange={(e) => pickStyle(e.target.value as StyleId)}>
          {STYLE_IDS.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        {style &&
          [...style.parts, ...style.colors].map((f) => (
            <button key={f.key} className={"cat" + (f.key === tab ? " on" : "")} onClick={() => setTab(f.key)}>
              {!("variants" in f) && <span className="ico bgico" style={{ background: picks[f.key] ? `#${picks[f.key]}` : f.palette[0] }} />}
              {label(f.key)}
            </button>
          ))}
      </nav>

      <section className="panel">
        <header>
          <h2>{style ? label(tab) : "Loading…"}</h2>
        </header>
        {style && part && (
          <div className="grid">
            {[...(part.optional ? ["none"] : []), ...part.variants].map((v) => (
              <button key={v} title={v} aria-label={`${part.key} ${v}`} className={"tile" + (picks[part.key] === v ? " on" : "")} onClick={() => set(part.key, v)}>
                <img src={uri(draw(style, { ...picks, [part.key]: v }))} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
        {color && (
          <>
            <label className="picker">
              <input type="color" value={picks[color.key] ? `#${picks[color.key]}` : "#000000"} onChange={(e) => set(color.key, e.target.value.slice(1))} />
              <span>{picks[color.key] ? `#${picks[color.key]}` : "Pick any colour"}</span>
            </label>
            <div className="bgs">
              {color.palette.map((c) => (
                <button key={c} title={c} aria-label={c} className={"bgdot" + (`#${picks[color.key]}` === c ? " on" : "")} style={{ background: c }} onClick={() => set(color.key, c.slice(1))} />
              ))}
            </div>
          </>
        )}
      </section>

      <main className="stage">
        <Link to="/create" search={{ face: undefined }} className="close-btn" aria-label="Back to the editor" title="Back to the editor">
          ×
        </Link>
        <div className="save">
          <button className="btn primary" onClick={() => setMenu((m) => !m)}>
            Save ›
          </button>
          {menu && (
            <div className="menu" onClick={() => setMenu(false)}>
              <a href={`/s/${id}.png?${query}`} download={`${id}.png`}>
                Download PNG
              </a>
              <a href={`/s/${id}.svg?${query}`} download={`${id}.svg`}>
                Download SVG
              </a>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(location.href);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1200);
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          )}
        </div>
        <div className="circle">
          <div className="disc" />
          <div className="art">{style && <img src={uri(draw(style, picks))} alt={`${label(id)} avatar`} />}</div>
        </div>
        <div className="actions">
          <input className="seed" aria-label="Seed" title="Seed: the same text always draws the same avatar" value={picks.seed ?? ""} maxLength={64} onChange={(e) => set("seed", e.target.value)} />
          <button className="btn primary" onClick={() => commit({ seed: randomSeed() })}>
            Shuffle
          </button>
        </div>
        <div className="history">
          <button className="icon-btn" title="Undo" aria-label="Undo" disabled={!hist.past.length} onClick={undo}>
            <Icon d={UNDO} />
          </button>
          <button className="icon-btn" title="Redo" aria-label="Redo" disabled={!hist.future.length} onClick={redo}>
            <Icon d={REDO} />
          </button>
        </div>
      </main>
    </div>
  );
}
