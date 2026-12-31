import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ORIGIN } from "../lib/site";
import { presets } from "../lib/presets";
import { A6nMark, Icon, REDO, UNDO } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, checkPicks, draw, resolved, withPaint, imagePath, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/avatar";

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

const label = (k: string) => k.replace(/Color$/, " colour").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()).replace(/\bai\b/i, "AI");
// Data URIs keep each thumbnail's SVG ids apart.
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
// koh-face thumbnails zoom to the part, so eyes and noses are big enough to tell apart.
// Zoomed to the part, so eyes and noses are big enough to tell apart. Koh face draws on a 200 box.
const CROPS: Record<string, string> = { eyes: "50 52 70 70", eyebrows: "50 40 70 70", nose: "60 72 50 50", mouth: "54 82 64 64", glasses: "42 45 86 86", facialHair: "40 65 90 90" };
// Objects put their faces at different heights, so tool thumbnails zoom less.
const TOOL_CROPS: Record<string, string> = { eyes: "128 128 256 256", mouth: "128 144 256 256", blush: "128 128 256 256" };
const crop = (svg: string, id: StyleId, key: string) => {
  const box = id === "koh-face" ? CROPS[key] : id === "koh-tool" ? TOOL_CROPS[key] : undefined;
  return box ? svg.replace(/viewBox="[^"]*"/, `viewBox="${box}"`) : svg;
};
// A fill sits with its colour in the Colours tab.
const PAINT_OF: Record<string, string> = { accentColor: "fill" };
const PAINTS = Object.values(PAINT_OF);
const LOOKS = "looks";
const COLOURS = "colours";
const randomSeed = () => Math.random().toString(36).slice(2, 10);

function StyleMenu({ id, onPick }: { id: StyleId; onPick: (next: StyleId) => void }) {
  const [open, setOpen] = useState(false);
  const [thumbs, setThumbs] = useState<Partial<Record<StyleId, string>>>({});
  useEffect(() => {
    for (const s of open ? STYLE_IDS : [id]) loadStyle(s).then((l) => setThumbs((t) => ({ ...t, [s]: uri(draw(l, { seed: "koh" })) })));
  }, [open, id]);
  return (
    <div className="style-menu">
      <button className="style-current" aria-expanded={open} aria-label="Avatar style" onClick={() => setOpen((o) => !o)}>
        {thumbs[id] ? <img src={thumbs[id]} alt="" /> : <i />}
        <span>{label(id)}</span>
        <b aria-hidden="true">▾</b>
      </button>
      {open && (
        <>
          <button className="scrim" aria-label="Close style list" onClick={() => setOpen(false)} />
          <div className="style-list">
            {STYLE_IDS.map((s) => (
              <button
                key={s}
                className={s === id ? "on" : ""}
                onClick={() => {
                  setOpen(false);
                  onPick(s);
                }}
              >
                {thumbs[s] ? <img src={thumbs[s]} alt="" /> : <i />}
                <span>{label(s)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Editor() {
  const { style: from, ...shared } = Route.useSearch();
  const [id, setId] = useState<StyleId>(from && isStyle(from) ? from : "koh-face");
  const [hist, setHist] = useState<{ past: Picks[]; now: Picks; future: Picks[] }>({ past: [], now: { seed: "koh", ...shared }, future: [] });
  // Held with its id, so a style never draws another style's parts while the next one loads.
  const [loaded, setLoaded] = useState<{ id: StyleId; style: Loaded } | null>(null);
  const style = loaded?.id === id ? loaded.style : null;
  const [tab, setTab] = useState(LOOKS);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const picks = hist.now;
  const commit = (now: Picks) => setHist((h) => ({ past: [...h.past, h.now].slice(-50), now, future: [] }));
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));

  useEffect(() => {
    let live = true;
    loadStyle(id).then((s) => {
      if (!live) return;
      // A shared link may carry parts this style does not have; drop them.
      setHist((h) => ({ ...h, now: Object.fromEntries(Object.entries(h.now).filter(([k, v]) => !checkPicks(s, { [k]: v }))) }));
      setLoaded({ id, style: s });
    });
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const query = new URLSearchParams(picks).toString();
  useEffect(() => {
    history.replaceState(null, "", `?style=${id}&${query}`);
  }, [id, query]);

  // A newly picked colour switches its paint on, even if another paint was chosen before.
  const set = (k: string, v: string) => {
    const rest = Object.fromEntries(Object.entries(picks).filter(([p]) => p !== PAINT_OF[k]));
    commit(style ? withPaint(style, { ...rest, [k]: v }) : { ...rest, [k]: v });
  };
  // What a new look or a reset carries over.
  const kept: Picks = { seed: picks.seed ?? "koh", ...(picks.animate && { animate: picks.animate }) };
  const unset = (...keys: string[]) => commit(Object.fromEntries(Object.entries(picks).filter(([k]) => !keys.includes(k))));
  const pickStyle = (next: StyleId) => {
    if (next === id) return;
    setId(next);
    setTab(LOOKS);
    setHist({ past: [], now: kept, future: [] });
  };

  const parts = style?.parts.filter((p) => !PAINTS.includes(p.key)) ?? [];
  const colors = style?.colors.filter((c) => c.palette.length > 1) ?? [];
  const part = parts.find((p) => p.key === tab);
  const shown = style ? resolved(style, picks) : {};
  const changed = Object.keys(picks).some((k) => k !== "seed" && k !== "animate");
  const thumb = ({ animate: _still, ...next }: Picks, key = "") => uri(crop(draw(style!, next), id, key));
  const nav = (key: string, text: string) => (
    <button key={key} className={"cat" + (tab === key ? " on" : "")} aria-current={tab === key} onClick={() => setTab(key)}>
      {text}
      {picks[key] !== undefined && <i className="dot" title="Changed" />}
    </button>
  );

  return (
    <div className="app">
      <nav className="rail">
        <Link to="/" className="brand" aria-label="a6n koh home">
          <A6nMark size={26} />
          <span className="brand-name">a6n</span>
          <span className="brand-sep" />
          <span className="brand-product">koh</span>
        </Link>
        <StyleMenu id={id} onPick={pickStyle} />
        {nav(LOOKS, "Looks")}
        {nav(COLOURS, "Colours")}
        <h3>Parts</h3>
        {parts.map((p) => nav(p.key, label(p.key)))}
      </nav>

      <section className="panel">
        <header>
          <h2>{label(tab)}</h2>
          {part && picks[part.key] !== undefined && (
            <button className="chip" onClick={() => unset(part.key)}>
              Reset
            </button>
          )}
          {!part && changed && (
            <button className="chip" onClick={() => commit(kept)}>
              Reset all
            </button>
          )}
        </header>
        {!style && <p className="loading">Loading…</p>}
        {style && tab === LOOKS && (
          <div className="grid">
            {presets(id, style).map((p) => (
              <button key={p.name} className="tile look" title={p.name} onClick={() => commit({ ...kept, ...withPaint(style, p.picks) })}>
                <img src={thumb({ seed: picks.seed ?? "koh", ...p.picks })} alt="" loading="lazy" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}
        {style && tab === COLOURS && (
          <div className="colours">
            {colors.map((c) => {
              const paint = style.parts.find((p) => p.key === PAINT_OF[c.key]);
              const value = picks[c.key] ? `#${picks[c.key]}` : undefined;
              return (
                <fieldset key={c.key}>
                  <legend>{label(c.key.replace(/Color$/, ""))}</legend>
                  {paint && (
                    <div className="paints">
                      {paint.variants.map((v) => (
                        <button key={v} className={"chip" + (shown[paint.key] === v ? " on" : "")} onClick={() => set(paint.key, v)}>
                          {label(v)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="swatches">
                    {c.palette.map((hex) => (
                      <button key={hex} title={hex} aria-label={`${label(c.key)} ${hex}`} className={"bgdot" + (value === hex ? " on" : "")} style={{ background: hex }} onClick={() => set(c.key, hex.slice(1))} />
                    ))}
                    <label className={"bgdot custom" + (value && !c.palette.includes(value) ? " on" : "")} title="Any colour" style={value && !c.palette.includes(value) ? { background: value } : undefined}>
                      <input type="color" aria-label={`Any ${label(c.key)}`} value={value ?? c.palette[0]} onChange={(e) => set(c.key, e.target.value.slice(1))} />
                    </label>
                  </div>
                </fieldset>
              );
            })}
          </div>
        )}
        {style && part && (
          <div className="grid">
            {[...(part.optional ? ["none"] : []), ...part.variants.filter((v) => !(part.optional && v === "none"))].map((v) => (
              <button key={v} title={label(v)} aria-label={`${part.key} ${v}`} aria-pressed={shown[part.key] === v} className={"tile" + (shown[part.key] === v ? " on" : "")} onClick={() => set(part.key, v)}>
                {v === "none" ? <span className="none">None</span> : <img src={thumb({ ...picks, ...(id === "koh-face" && part.key === "eyes" ? { glasses: "none" } : {}), [part.key]: v }, part.key)} alt="" loading="lazy" />}
              </button>
            ))}
          </div>
        )}
      </section>

      <main className="stage">
        <Link to="/" className="close-btn" aria-label="Close editor" title="Close">
          ×
        </Link>
        <div className="save">
          <button className="btn primary" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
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
            </div>
          )}
        </div>
        <div className="circle">
          <div className="disc" />
          <div className="art">{style && <img src={uri(draw(style, picks))} alt={`${label(id)} avatar`} />}</div>
        </div>
        <div className="actions">
          <button className="btn primary big" onClick={() => commit({ ...picks, seed: randomSeed() })} title="Same look, new person">
            Shuffle
          </button>
          <button
            className="btn big"
            onClick={() => {
              navigator.clipboard.writeText(location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
          >
            {copied ? "Copied ✓" : "Copy link"}
          </button>
          <button className={"btn big" + (picks.animate ? " on" : "")} aria-pressed={!!picks.animate} onClick={() => (picks.animate ? unset("animate") : commit({ ...picks, animate: "1" }))}>
            Animate
          </button>
        </div>
        <label className="seed-field">
          Name or seed
          <input className="seed" value={picks.seed ?? ""} maxLength={64} onChange={(e) => commit({ ...picks, seed: e.target.value })} />
        </label>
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
