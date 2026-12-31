import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { PNG_SIZES, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { snippets, type Output } from "../lib/snippets";

export function ApiPanel({ id, style, picks }: { id: StyleId; style: Loaded; picks: Picks }) {
  const [out, setOut] = useState<Output>({ type: "svg", size: 256 });
  const [copied, setCopied] = useState("");
  const rows: [string, number][] = [...style.parts.map((p): [string, number] => [p.key, p.variants.length]), ...style.colors.map((c): [string, number] => [c.key, c.palette.length])];
  return (
    <div className="api">
      <div className="chips-row">
        {(["svg", "png"] as const).map((type) => (
          <button key={type} className={"chip" + (out.type === type ? " on" : "")} aria-pressed={out.type === type} onClick={() => setOut({ ...out, type })}>
            {type.toUpperCase()}
          </button>
        ))}
        <select aria-label="Size in pixels" value={out.size} onChange={(e) => setOut({ ...out, size: Number(e.target.value) })}>
          {PNG_SIZES.map((n) => (
            <option key={n} value={n}>
              {n} px
            </option>
          ))}
        </select>
      </div>
      {out.type === "png" && picks.animate && <p>PNG is a still. Use SVG to keep the movement, or add t=seconds for one frame of it.</p>}
      {snippets(id, picks, out).map((s) => (
        <section key={s.name}>
          <header>
            <h3>{s.name}</h3>
            <button
              className="chip"
              onClick={() => {
                navigator.clipboard.writeText(s.code);
                setCopied(s.name);
                setTimeout(() => setCopied(""), 1200);
              }}
            >
              {copied === s.name ? "Copied ✓" : "Copy"}
            </button>
          </header>
          <pre>
            <code>{s.code}</code>
          </pre>
        </section>
      ))}
      <h3>Options</h3>
      <table>
        <tbody>
          <tr>
            <td>
              <code>seed</code>
            </td>
            <td>{picks.seed}</td>
          </tr>
          {rows.map(([key, n]) => (
            <tr key={key}>
              <td>
                <code>{key}</code>
              </td>
              <td>{picks[key] ?? <span>from seed · {n} choices</span>}</td>
            </tr>
          ))}
          <tr>
            <td>
              <code>animate</code>
            </td>
            <td>{picks.animate ?? <span>off</span>}</td>
          </tr>
        </tbody>
      </table>
      <p>
        <Link to="/docs" search={{ style: id }} hash="reference">
          Every value
        </Link>{" "}
        · <a href={`/s/${id}.json`}>JSON Schema</a>
      </p>
    </div>
  );
}
