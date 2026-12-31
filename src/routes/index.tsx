import { Link, createFileRoute } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useState } from "react";
import { A6nMark, SiteHead } from "../components/brand";
import { draw, loadStyle, type Loaded, type StyleId } from "../lib/dicebear";

export const Route = createFileRoute("/")({ component: Landing });

const WALL: StyleId[] = ["koh-face", "koh-face", "koh-tool", "koh-ai"];
const COUNT = 66;
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const styleAt = (k: number) => (k * 7) % WALL.length;

function Landing() {
  const [styles, setStyles] = useState<Loaded[] | null>(null);
  const [seeds, setSeeds] = useState<string[]>([]);
  useEffect(() => {
    const visit = Math.random().toString(36).slice(2, 9);
    setSeeds(Array.from({ length: COUNT }, (_, k) => `${visit}-${k}`));
    Promise.all(WALL.map(loadStyle)).then(setStyles);
  }, []);
  // Every couple of seconds one tile is redrawn, so the engine is seen working.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const k = Math.floor(Math.random() * COUNT);
      setSeeds((all) => all.map((s, i) => (i === k ? `${s}x`.slice(-64) : s)));
    }, 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="land">
      <SiteHead>
        <Link to="/docs" className="btn">
          Docs
        </Link>
        <Link to="/create" search={{}} className="btn primary">
          Create yours
        </Link>
      </SiteHead>
      <section className="hero">
        <h1>Personas</h1>
        <p>Hand-drawn avatars you build in a minute. Give your customers a face, a tool or a mascot that stands for the help a6n gives their business. Download it or share a link.</p>
        <Link to="/create" search={{}} className="btn primary big">
          Make your persona
        </Link>
      </section>
      <div className="wall" aria-label="Sample avatars">
        {Array.from({ length: COUNT }, (_, k) => {
          if (!styles || !seeds[k]) return <i key={k} className="cell" />;
          const i = styleAt(k);
          const style = { "--d": `${((k * 37) % 60) * 14}ms` } as CSSProperties;
          return (
            <Link key={seeds[k]} to="/create" search={{ style: WALL[i], seed: seeds[k] }} className="cell face" style={style} aria-label="Edit this avatar">
              <img src={uri(draw(styles[i], { seed: seeds[k] }))} alt="" />
            </Link>
          );
        })}
      </div>
      <footer className="land-foot">
        <A6nMark size={18} />
        <span>Made by a6n</span>
      </footer>
    </div>
  );
}
