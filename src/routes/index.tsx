import { Link, createFileRoute } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { A6nMark } from "../components/brand";
import { previewSvg } from "../lib/avatar";
import { mascotStates, randomState, sampleCode, sampleStates, wall } from "../lib/samples";

export const Route = createFileRoute("/")({ component: Landing });

const FIXED_CELLS = wall();
const FIXED = {
  face: sampleStates(FIXED_CELLS.length),
  ai: mascotStates("ai", FIXED_CELLS.length),
  tool: mascotStates("tool", FIXED_CELLS.length),
};

const familyOf = (k: "face" | "ai" | "tool") => (k === "face" ? "human" : k);

function Landing() {
  const [seed, setSeed] = useState<string | null>(null);
  const [bumps, setBumps] = useState<Record<number, number>>({});
  const [holes, setHoles] = useState<Record<number, boolean>>({});
  useEffect(() => setSeed(Math.random().toString(36).slice(2, 9)), []);
  // Server and first client render use a fixed layout so hydration matches; the effect swaps in a random one.
  const cells = useMemo(() => (seed ? wall(11, 6, seed) : FIXED_CELLS), [seed]);
  const isEmpty = (k: number) => holes[k] ?? cells[k].empty;
  // Every couple of seconds the wall changes: a tile is redrawn with a new avatar, or a gap opens or fills, so the engine is seen working.
  useEffect(() => {
    if (!seed || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setHoles({});
    setBumps({});
    const open = cells.map((c) => c.empty);
    const t = setInterval(() => {
      const pick = (n: number) => Math.floor(Math.random() * n);
      const redraw = [pick(cells.length)];
      if (Math.random() < 0.45) {
        const k = pick(cells.length);
        const gaps = open.filter(Boolean).length;
        if (!(open[k] ? gaps <= 6 : gaps >= 20)) {
          open[k] = !open[k];
          redraw.push(k);
          setHoles((h) => ({ ...h, [k]: open[k] }));
        }
      }
      setBumps((b) => {
        const next = { ...b };
        for (const k of redraw) next[k] = (next[k] ?? 0) + 1;
        return next;
      });
    }, 1800);
    return () => clearInterval(t);
  }, [seed, cells]);
  const items = useMemo(
    () =>
      cells.map((c, k) => {
        if (isEmpty(k)) return null;
        const state = seed ? randomState(`${seed}-${bumps[k] ?? 0}`, c.kind, c.i) : FIXED[c.kind][c.i];
        return { svg: previewSvg(familyOf(c.kind), state), code: sampleCode(state, familyOf(c.kind)) };
      }),
    [cells, seed, bumps, holes],
  );

  return (
    <div className="land">
      <header className="land-head">
        <a className="brand" href="https://a6n.ai" aria-label="a6n">
          <A6nMark />
          <span className="brand-name">a6n</span>
          <span className="brand-sep" />
          <span className="brand-product">koh</span>
        </a>
        <Link to="/create" search={{ face: undefined }} className="btn primary">
          Create yours
        </Link>
      </header>
      <section className="hero">
        <h1>Personas</h1>
        <p>Hand-drawn avatars you build in a minute. Give your customers a face, a tool or an AI avatar that stands for the help a6n gives their business. Download it or share a link.</p>
        <Link to="/create" search={{ face: undefined }} className="btn primary big">
          Make your persona
        </Link>
      </section>
      <div className="wall" aria-label="Sample avatars">
        {cells.map((c, k) => {
          const it = items[k];
          if (!it) return <i key={k} className="cell" />;
          const style = { "--d": `${((k * 37) % 60) * 14}ms` } as CSSProperties;
          return <Link key={`${seed}-${k}-${bumps[k] ?? 0}`} to="/create" search={{ face: it.code }} className="cell face" style={style} aria-label="Edit this avatar" dangerouslySetInnerHTML={{ __html: it.svg }} />;
        })}
      </div>
      <footer className="land-foot">
        <A6nMark size={18} />
        <span>Made by a6n</span>
      </footer>
    </div>
  );
}
