import { Link, createFileRoute } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useState } from "react";
import { Brand } from "../components/brand";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { SiteFooter } from "../components/site-footer";
import { ABOUT, STYLE_IDS, draw, imagePath, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { ORIGIN } from "../lib/site";
import landing from "../landing.css?url";

const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)];
const groundOf = (folk: Loaded | undefined, seed: string) => {
  const grounds = folk?.colors.find((c) => c.key === "backgroundColor")?.palette;
  return grounds?.[sum(seed) % grounds.length];
};
// Extra room above the head, so a moving face is not cut flat at the top.
const roomy = (svg: string) => svg.replace(/viewBox="0 0 (\d+) (\d+)"/, (_, w, h) => `viewBox="0 ${-h * 0.06} ${w} ${h * 1.06}"`);
const portrait = (folk: Loaded, picks: Picks) => `data:image/svg+xml,${encodeURIComponent(roomy(draw(folk, picks)))}`;

export const Route = createFileRoute("/")({
  // The name is picked on the server, so the first HTML already has the face and its colour.
  loader: async () => {
    const name = randomName();
    const folk = await loadStyle("folk");
    const ground = groundOf(folk, name);
    // The face travels inside the first HTML, so it needs no second request.
    return { name, ground, art: portrait(folk, { seed: name, ...(ground && { backgroundColor: ground.slice(1) }), animate: "1" }) };
  },
  head: () => ({ links: [{ rel: "stylesheet", href: landing }, { rel: "canonical", href: `${ORIGIN}/` }] }),
  component: Landing,
});

const NAMES = ["ana", "ravi", "milo", "zara", "noor", "felix", "ines", "kofi"];
const WALL: StyleId[] = ["folk", "spark", "folk", "orb", "folk", "mood"];
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const cap = (id: string) => id.replace(/^./, (c) => c.toUpperCase());
const sum = (s: string) => [...s].reduce((n, c) => n + c.charCodeAt(0), 0);

function useStyles(ids: StyleId[]) {
  const [loaded, setLoaded] = useState<Partial<Record<StyleId, Loaded>>>({});
  const key = ids.join();
  useEffect(() => {
    for (const id of key.split(",") as StyleId[]) loadStyle(id).then((s) => setLoaded((l) => ({ ...l, [id]: s })));
  }, [key]);
  return loaded;
}

function Landing() {
  const first = Route.useLoaderData();
  const [name, setName] = useState(first.name);
  const [active, setActive] = useState<StyleId>("folk");
  const styles = useStyles(["folk", "spark", "orb", "mood", active]);
  const seed = name.trim() || "koh";
  // The page wears the background of the face it is showing. The colours are the avatar's own.
  const ground = groundOf(styles.folk, seed) ?? first.ground;
  const face: Picks = { seed, ...(ground && { backgroundColor: ground.slice(1) }) };
  const url = `${ORIGIN}/s/${active}.svg?seed=${encodeURIComponent(seed)}`;
  const [copied, setCopied] = useState(false);
  // A media query inside an <img> does not always see the setting, so ask the page.
  const motion: Picks = useMediaQuery("(prefers-reduced-motion: reduce)", false) ? {} : { animate: "1" };
  const art = styles.folk && portrait(styles.folk, { ...face, ...motion });

  return (
    <main className="land" style={(ground ? { "--ground": ground } : {}) as CSSProperties}>
      <section className="hero">
        <a className="skip" href="#styles">
          Skip to styles
        </a>
        <header className="bar">
          <Brand />
          <nav aria-label="Site">
            <Link to="/docs">Docs</Link>
            <Link to="/create" className="pill">
              Open editor
            </Link>
          </nav>
        </header>
        <div className="hero-copy">
          <h1>Every name has a face.</h1>
          <p>Type yours. The same name always draws the same avatar.</p>
          <label className="name">
            <span>Your name</span>
            <input value={name} maxLength={64} autoComplete="off" spellCheck={false} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="actions">
            <Link to="/create" search={{ style: "folk", ...face } as Record<string, string>} className="pill solid">
              Make it yours
            </Link>
            <a href="#styles" className="pill">
              See all styles
            </a>
          </div>
        </div>
        <div className="hero-face">
          {/* Before the style loads, the same face comes as an image from the server. */}
          <img key={seed} src={art ?? (seed === first.name ? first.art : imagePath("folk", { ...face, ...motion }))} alt={`Avatar for ${seed}`} width={512} height={512} fetchPriority="high" />
        </div>
      </section>

      <section className="cast" id="styles">
        <h2>Twelve ways to be {seed}.</h2>
        <div className="cast-grid">
          <ul>
            {STYLE_IDS.map((id) => (
              <li key={id}>
                <Link to="/create" search={{ style: id, seed } as Record<string, string>} aria-current={active === id || undefined} onPointerEnter={() => setActive(id)} onFocus={() => setActive(id)}>
                  <img src={`/s/${id}.svg?seed=koh`} alt="" width={56} height={56} loading="lazy" />
                  <strong>{cap(id)}</strong>
                  <span>{ABOUT[id][0]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="preview" aria-hidden="true">
            {styles[active] && <img key={active} src={uri(draw(styles[active], { ...(active === "folk" ? face : { seed }), ...motion }))} alt="" />}
          </div>
        </div>
      </section>

      <section className="marquee" aria-label="Sample avatars">
        {[0, 1].map((row) => (
          <div key={row} className={row ? "run back" : "run"}>
            {/* Drawn twice so the loop has no gap. */}
            {Array.from({ length: 24 }, (_, k) => {
              const n = (k % 12) + row * 12;
              const id = WALL[n % WALL.length];
              const s = styles[id];
              return <span key={k}>{s && <img src={uri(draw(s, { seed: `${NAMES[n % NAMES.length]}-${n}`, ...motion }))} alt="" loading="lazy" />}</span>;
            })}
          </div>
        ))}
      </section>

      <section className="take">
        <h2>One address is the whole API.</h2>
        <code>{url}</code>
        <div className="actions">
          <button
            type="button"
            className="pill solid"
            onClick={() => {
              navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy address"}
          </button>
          <Link to="/docs" className="pill">
            Read the docs
          </Link>
        </div>
        <p>
          Working with an agent? Run <code>claude mcp add --transport http koh {ORIGIN}/mcp</code>
        </p>
        <SiteFooter art={art} />
      </section>
    </main>
  );
}
