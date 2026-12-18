import { Link, createFileRoute } from "@tanstack/react-router";
import { previewSvg } from "../lib/avatar";
import { TOOL_SVG, sampleCode, sampleStates, wall } from "../lib/samples";

export const Route = createFileRoute("/")({ component: Landing });

const CELLS = wall();
const FACES = sampleStates(CELLS.filter((c) => c.kind === "face").length);
const SVGS = FACES.map((s) => previewSvg("human", s));
const CODES = FACES.map(sampleCode);

function Landing() {
  return (
    <div className="land">
      <header className="land-head">
        <span className="logo">koh</span>
        <Link to="/create" search={{ face: undefined }} className="btn primary">
          Create yours
        </Link>
      </header>
      <section className="hero">
        <h1>Faces</h1>
        <p>Hand-drawn portraits you build in a minute. Give your customers a face, a tool or an AI avatar that stands for the help a6n gives their business. Download it or share a link.</p>
        <Link to="/create" search={{ face: undefined }} className="btn primary big">
          Make your face
        </Link>
      </section>
      <div className="wall" aria-label="Sample faces">
        {CELLS.map((c, k) => {
          const style = { animationDelay: `${((k * 37) % 60) * 14}ms` };
          if (c.kind === "empty") return <i key={k} className="cell" />;
          if (c.kind === "tool") return <i key={k} className="cell tool" style={style} dangerouslySetInnerHTML={{ __html: TOOL_SVG[c.name] }} />;
          return (
            <Link key={k} to="/create" search={{ face: CODES[c.i] }} className="cell face" style={style} aria-label="Edit this face" dangerouslySetInnerHTML={{ __html: SVGS[c.i] }} />
          );
        })}
      </div>
    </div>
  );
}
