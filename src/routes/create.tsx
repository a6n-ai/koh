import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ORIGIN } from "../lib/site";
import { presets } from "../lib/presets";
import { ApiPanel } from "../components/api-panel";
import { A6nMark, Icon, REDO, UNDO } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, checkPicks, draw, resolved, imagePath, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { KINDS, exportVideo, type Kind } from "../lib/video";

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) as Record<string, string>,
  loaderDeps: ({ search }) => search,
  // A shared link previews as the avatar it opens.
  head: ({ match }) => {
    const { style = "folk", face: _old, ...picks } = match.search;
    const image = isStyle(style) ? `${ORIGIN}${imagePath(style, picks, "png", 1024)}` : undefined;
    return { meta: [{ title: "Editor - Personas by a6n" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }, { name: "twitter:card", content: "summary_large_image" }] : [])] };
  },
  component: Editor,
});

const label = (k: string) => k.replace(/Color$/, " colour").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
// Data URIs keep each thumbnail's SVG ids apart.
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
// folk thumbnails zoom to the part, so eyes and noses are big enough to tell apart.
// Zoomed to the part, so eyes and noses are big enough to tell apart. Folk draws on a 200 box.
const CROPS: Record<string, string> = { eyes: "50 52 70 70", eyebrows: "50 40 70 70", nose: "60 72 50 50", mouth: "54 82 64 64", glasses: "42 45 86 86", facialHair: "40 65 90 90" };
const crop = (svg: string, id: StyleId, key: string) => {
  const box = id === "folk" ? CROPS[key] : undefined;
  return box ? svg.replace(/viewBox="[^"]*"/, `viewBox="${box}"`) : svg;
};
const LOOKS = "looks";
const COLOURS = "colours";
const API = "api";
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
  // A frame time freezes the picture, which an editor never wants.
  const { style: from, t: _frame, ...still } = Route.useSearch() as Picks;
  const [id, setId] = useState<StyleId>(from && isStyle(from) ? from : "folk");
  const [hist, setHist] = useState<{ past: Picks[]; now: Picks; future: Picks[] }>({ past: [], now: { seed: "koh", ...still }, future: [] });
  // Held with its id, so a style never draws another style's parts while the next one loads.
  const [loaded, setLoaded] = useState<{ id: StyleId; style: Loaded } | null>(null);
  const style = loaded?.id === id ? loaded.style : null;
  const [tab, setTab] = useState(LOOKS);
  const [menu, setMenu] = useState(false);
  // What a video export is doing, or why it failed.
  const [video, setVideo] = useState("");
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

  const save = async (kind: Kind) => {
    if (!style || video.endsWith("%")) return;
    try {
      setVideo("Making 0%");
      const file = await exportVideo(style, picks, kind, 1024, (done) => setVideo(`Making ${Math.floor(done * 100)}%`));
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: `${id}.${KINDS[kind].ext}` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setVideo("");
    } catch (error) {
      setVideo(error instanceof Error ? error.message : "Export failed");
    }
  };
  const set = (k: string, v: string) => commit({ ...picks, [k]: v });
  // What a new look or a reset carries over.
  const kept: Picks = { seed: picks.seed ?? "koh", ...(picks.animate && { animate: picks.animate }) };
  const unset = (...keys: string[]) => commit(Object.fromEntries(Object.entries(picks).filter(([k]) => !keys.includes(k))));
  const pickStyle = (next: StyleId) => {
    if (next === id) return;
    setId(next);
    setTab(LOOKS);
    setHist({ past: [], now: kept, future: [] });
  };

  const parts = style?.parts ?? [];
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
        {nav(API, "API")}
        <h3>Parts</h3>
        {parts.map((p) => nav(p.key, label(p.key)))}
      </nav>

      <section className="panel">
        <header>
          <h2>{tab === API ? "API" : label(tab)}</h2>
          {part && picks[part.key] !== undefined && (
            <button className="chip" onClick={() => unset(part.key)}>
              Reset
            </button>
          )}
          {!part && tab !== API && changed && (
            <button className="chip" onClick={() => commit(kept)}>
              Reset all
            </button>
          )}
        </header>
        {!style && <p className="loading">Loading…</p>}
        {style && tab === LOOKS && (
          <div className="grid">
            {presets(id, style).map((p) => (
              <button key={p.name} className="tile look" title={p.name} onClick={() => commit({ ...kept, ...p.picks })}>
                <img src={thumb({ seed: picks.seed ?? "koh", ...p.picks })} alt="" loading="lazy" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}
        {style && tab === API && <ApiPanel id={id} style={style} picks={picks} />}
        {style && tab === COLOURS && (
          <div className="colours">
            {colors.map((c) => {
              const value = picks[c.key] ? `#${picks[c.key]}` : undefined;
              return (
                <fieldset key={c.key}>
                  <legend>{label(c.key.replace(/Color$/, ""))}</legend>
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
                {v === "none" ? <span className="none">None</span> : <img src={thumb({ ...picks, ...(id === "folk" && part.key === "eyes" ? { glasses: "none" } : {}), [part.key]: v }, part.key)} alt="" loading="lazy" />}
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
              <div className="menu-label">Animation, 1024 px</div>
              {(Object.keys(KINDS) as Kind[]).map((kind) => (
                <button key={kind} onClick={() => save(kind)}>
                  {KINDS[kind].label}
                </button>
              ))}
            </div>
          )}
          {video && <p role="status">{video}</p>}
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
