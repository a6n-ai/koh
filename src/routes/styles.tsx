import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  const [picks, setPicks] = useState<Picks>({ seed: "koh" });
  const [style, setStyle] = useState<Loaded | null>(null);
  const [tab, setTab] = useState("");

  useEffect(() => {
    const { style: from, ...rest } = Object.fromEntries(new URLSearchParams(location.search));
    if (from && isStyle(from)) setId(from);
    if (Object.keys(rest).length) setPicks(rest);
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

  const set = (k: string, v: string) => setPicks((p) => ({ ...p, [k]: v }));
  const part = style?.parts.find((p) => p.key === tab);
  const color = style?.colors.find((c) => c.key === tab);

  return (
    <main className="styles-page">
      <header>
        <Link to="/create" search={{ face: undefined }}>← Editor</Link>
        <h1>More styles</h1>
        <p>Drawn by DiceBear from CC0 artwork.</p>
      </header>
      <nav className="chips">
        {STYLE_IDS.map((s) => (
          <button key={s} className={"chip" + (s === id ? " on" : "")} onClick={() => (setId(s), setPicks({ seed: picks.seed }))}>
            {label(s)}
          </button>
        ))}
      </nav>
      {!style ? (
        <p>Loading…</p>
      ) : (
        <div className="styles-cols">
          <section className="styles-preview">
            <img src={uri(draw(style, picks))} alt={`${label(id)} avatar`} width={320} height={320} />
            <div className="chips">
              <input aria-label="Seed" value={picks.seed ?? ""} maxLength={64} onChange={(e) => set("seed", e.target.value)} />
              <button className="chip" onClick={() => setPicks({ seed: randomSeed() })}>Shuffle</button>
            </div>
            <div className="chips">
              <a className="chip" href={`/s/${id}.svg?${query}`} download={`${id}.svg`}>SVG</a>
              <a className="chip" href={`/s/${id}.png?${query}`} download={`${id}.png`}>PNG</a>
              <button className="chip" onClick={() => navigator.clipboard.writeText(location.href)}>Copy link</button>
            </div>
          </section>
          <section>
            <nav className="chips">
              {[...style.parts, ...style.colors].map((f) => (
                <button key={f.key} className={"chip" + (f.key === tab ? " on" : "")} onClick={() => setTab(f.key)}>
                  {label(f.key)}
                </button>
              ))}
            </nav>
            {part && (
              <div className="grid">
                {[...(part.optional ? ["none"] : []), ...part.variants].map((v) => (
                  <button key={v} title={v} aria-label={`${part.key} ${v}`} className={"tile" + (picks[part.key] === v ? " on" : "")} onClick={() => set(part.key, v)}>
                    <img src={uri(draw(style, { ...picks, [part.key]: v }))} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            {color && (
              <div className="bgs">
                {color.palette.map((c) => (
                  <button key={c} title={c} aria-label={c} className={"bgdot" + (`#${picks[color.key]}` === c ? " on" : "")} style={{ background: c }} onClick={() => set(color.key, c.slice(1))} />
                ))}
                <input type="color" aria-label="Custom colour" onChange={(e) => set(color.key, e.target.value.slice(1))} />
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
