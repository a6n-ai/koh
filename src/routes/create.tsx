import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ORIGIN } from "../lib/site";
import { A6nMark, Icon, REDO, UNDO } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, checkPicks, draw, withPaint, imagePath, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/dicebear";

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) as Record<string, string>,
  loaderDeps: ({ search }) => search,
  // A shared link previews as the avatar it opens.
  head: ({ match }) => {
    const { style = "koh-face", face: _old, ...picks } = match.search;
    const image = isStyle(style) ? `${ORIGIN}${imagePath(style, picks, "png", 1024)}` : undefined;
    return { meta: [{ title: "Editor - Personas by a6n" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }, { name: "twitter:card", content: "summary_large_image" }] : [])] };
  },
  component: Editor,
});

const label = (k: string) => k.replace(/Color$/, " colour").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
// Data URIs keep each thumbnail's SVG ids apart.
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
// koh-face thumbnails zoom to the part, so eyes and noses are big enough to tell apart.
const CROPS: Record<string, string> = {
  ears: "97 118 318 318",
  mouth: "166 266 172 172",
  brows: "190 142 133 133",
  eyes: "190 186 133 133",
  nose: "219 257 82 82",
  eyewear: "158 165 197 197",
};
const crop = (svg: string, id: StyleId, key: string) => (id === "koh-face" && CROPS[key] ? svg.replace('viewBox="0 0 512 512"', `viewBox="${CROPS[key]}"`) : svg);
const PAINT_OF: Record<string, string> = { skinColor: "skin", hairColor: "hairFill", accentColor: "fill" };
const randomSeed = () => Math.random().toString(36).slice(2, 10);

function Editor() {
  const { style: from, ...shared } = Route.useSearch();
  const [id, setId] = useState<StyleId>(from && isStyle(from) ? from : "koh-face");
  const [hist, setHist] = useState<{ past: Picks[]; now: Picks; future: Picks[] }>({ past: [], now: { seed: "koh", ...shared }, future: [] });
  const [style, setStyle] = useState<Loaded | null>(null);
  const [tab, setTab] = useState("");
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const picks = hist.now;
  const commit = (now: Picks) => setHist((h) => ({ past: [...h.past, h.now].slice(-50), now, future: [] }));
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));

  useEffect(() => {
    let live = true;
    setStyle(null);
    loadStyle(id).then((s) => {
      if (!live) return;
      // A shared link may carry parts this style does not have; drop them.
      setHist((h) => ({ ...h, now: Object.fromEntries(Object.entries(h.now).filter(([k, v]) => !checkPicks(s, { [k]: v }))) }));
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

  const set = (k: string, v: string) => commit(style ? withPaint(style, { ...omitPaint(k), [k]: v }) : { ...picks, [k]: v });
  // A newly picked colour switches its paint on, even if another paint was chosen before.
  const omitPaint = (k: string) => Object.fromEntries(Object.entries(picks).filter(([p]) => p !== PAINT_OF[k]));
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
                <img src={uri(crop(draw(style, { ...picks, ...(id === "koh-face" && part.key === "eyes" ? { eyewear: "none" } : {}), [part.key]: v }), id, part.key))} alt="" loading="lazy" />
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
                  <a key={n} href={imagePath(id, picks, "png", n)} download={`${id}-${n}.png`}>
                    {n}
                  </a>
                ))}
              </div>
              <a href={imagePath(id, picks)} download={`${id}.svg`}>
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
