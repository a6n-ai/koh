import { Link, createFileRoute } from "@tanstack/react-router";
import { A6nMark, SiteHead } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, isStyle, loadStyle, type StyleId } from "../lib/avatar";
import { TOOLS } from "../lib/mcp";
import { SHEET_MAX } from "../lib/sheet";
import { snippets } from "../lib/snippets";
import { ORIGIN } from "../lib/site";

// What each style is, and whose art it is. A new style will not typecheck until it is listed.
const ABOUT: Record<StyleId, [string, string]> = {
  folk: ["People with hair, glasses and clothes", "DiceBear “Jonna”, CC0"],
  kit: ["Soft icons for tools and teams", "Lucide, ISC"],
  spark: ["Mascots for AI agents", "DiceBear “Gaze”, CC0"],
  ink: ["Black line portraits", "DiceBear, CC0"],
  crew: ["Hand-drawn people", "DiceBear, CC0"],
  sketch: ["Editorial line people", "DiceBear, CC0"],
  sprite: ["Small creatures", "DiceBear, CC0"],
  pebble: ["Thumb characters", "DiceBear, CC0"],
  blob: ["Flat shapes with faces", "DiceBear “Shape Face”, CC0"],
  orb: ["Turning 3D shapes that move", "DiceBear “Gaze 3D”, CC0"],
  mood: ["Round faces with expressions", "DiceBear, CC0"],
  mono: ["Initials from a name or email", "DiceBear, CC0; set in Geist, OFL"],
};

const TOC: [string, string][] = [
  ["start", "Quick start"],
  ["editor", "Editor"],
  ["seeds", "Seeds"],
  ["mcp", "MCP tools"],
  ["images", "HTTP API"],
  ["styles", "Styles"],
  ["reference", "Option reference"],
  ["limits", "Limits"],
];

const REQUEST = `curl -s ${ORIGIN}/mcp -H 'content-type: application/json' -d '{
  "jsonrpc": "2.0", "id": 1, "method": "tools/call",
  "params": { "name": "create_avatar", "arguments": {
    "style": "folk", "seed": "ana",
    "options": { "hair": "curls", "glasses": "panto" },
    "format": "png", "size": 256
  } }
}'`;

export const Route = createFileRoute("/docs")({
  validateSearch: (s: Record<string, unknown>): { style?: StyleId } => (typeof s.style === "string" && isStyle(s.style) ? { style: s.style } : {}),
  loaderDeps: ({ search }) => search,
  // Only the option names and values travel to the page, not the artwork.
  loader: async ({ deps }) => {
    const id = deps.style ?? "folk";
    const { parts, colors } = await loadStyle(id);
    return { id, parts, colors };
  },
  head: () => ({
    meta: [
      { title: "Docs: Personas by a6n" },
      { name: "description", content: "How to make avatars with the koh MCP server and plain image URLs: tools, SVG and PNG links, styles and limits." },
    ],
  }),
  component: Docs,
});

function Docs() {
  const { id, parts, colors } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <div className="land">
      <SiteHead>
        <Link to="/create" search={{}} className="btn primary">
          Create yours
        </Link>
      </SiteHead>
      <main className="docs">
        <h1>Docs</h1>
        <p className="lead">Make faces, initials, icons, mascots and more from an AI agent or a plain URL. Free, no sign-up, no key.</p>
        <nav className="toc" aria-label="On this page">
          {TOC.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>

        <h2 id="start">Quick start</h2>
        <p>Add the server to your agent. It speaks stateless JSON-RPC over POST at <code>{ORIGIN}/mcp</code>.</p>
        <pre>
          <code>{`claude mcp add --transport http koh ${ORIGIN}/mcp`}</code>
        </pre>
        <p>Or call it directly. This returns links, the SVG and an inline PNG:</p>
        <pre>
          <code>{REQUEST}</code>
        </pre>
        <p>
          Agents can also read <a href="/llms.txt">/llms.txt</a> and the <a href="/.well-known/mcp/server-card.json">server card</a>.
        </p>

        <h2 id="editor">Editor</h2>
        <ul>
          <li>Pick a style at the top left.</li>
          <li><b>Looks</b> are presets. They change the expression or colours and keep your seed.</li>
          <li><b>Colours</b> and <b>Parts</b> change one thing at a time. <b>Reset</b> returns to what the seed chose.</li>
          <li><b>Shuffle</b> picks a new seed. <b>Name or seed</b> takes your own.</li>
          <li><b>Animate</b> moves the eyes, mouth and head. <b>Copy link</b> shares the exact avatar. <b>Save</b> downloads PNG or SVG.</li>
          <li>For video editors, <b>Save</b> also makes one seamless loop: PNG frames (.zip) for Premiere, DaVinci Resolve or After Effects, transparent WebM for HyperFrames, and MP4 for everything else. PNG frames and WebM are transparent, except Kit and Mono, which keep their background. MP4 always has one.</li>
          <li>Cmd or Ctrl with Z undoes.</li>
        </ul>

        <h2 id="seeds">Seeds</h2>
        <p>
          A seed is any text up to 64 characters, such as a name, an email or a user id. The same style and seed always draw the same avatar, so you can store
          the URL and nothing else. <code>mono</code> writes the seed’s initials. To fix one thing and let the seed choose the rest, add it to the URL:
        </p>
        <pre>
          <code>{`<img src="${ORIGIN}/s/mood.svg?seed=ana&mouth=grin&animate=1">`}</code>
        </pre>
        <p>A seed is visible in the URL, so pass an id if you would rather not share a name or email.</p>

        <h2 id="mcp">MCP tools</h2>
        <p>Parts you leave out follow the seed, so the same seed repeats an avatar.</p>
        {TOOLS.map((t) => (
          <section key={t.name}>
            <h3>{t.name}</h3>
            <p>{t.description}</p>
            {Object.keys(t.inputSchema.properties).length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>Argument</th>
                    <th>Type</th>
                    <th>Required</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(t.inputSchema.properties as Record<string, { type: string }>).map(([k, v]) => (
                    <tr key={k}>
                      <td>
                        <code>{k}</code>
                      </td>
                      <td>{v.type}</td>
                      <td>{(t.inputSchema.required as string[]).includes(k) ? "yes" : "no"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}

        <h2 id="images">HTTP API</h2>
        <p>Every endpoint is a <code>GET</code>, needs no key, and allows any origin.</p>
        <table>
          <thead>
            <tr>
              <th>URL</th>
              <th>Returns</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>/s/&lt;style&gt;.svg?seed=ana</code></td>
              <td>SVG</td>
            </tr>
            <tr>
              <td><code>/s/&lt;style&gt;.png?seed=ana&amp;size=512</code></td>
              <td>PNG</td>
            </tr>
            <tr>
              <td><code>/s/&lt;style&gt;.json</code></td>
              <td>JSON Schema of the style’s parts and colours</td>
            </tr>
            <tr>
              <td><code>/sheet/&lt;style&gt;.png?seeds=ana,bo</code></td>
              <td>Up to 12 avatars on one sheet (also <code>.svg</code>)</td>
            </tr>
            <tr>
              <td><code>/create?style=&lt;style&gt;&amp;seed=ana</code></td>
              <td>The editor, opened on that avatar</td>
            </tr>
          </tbody>
        </table>
        <h3>Query parameters</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["seed", "Any text up to 64 characters."],
              ["size", `${PNG_SIZES.join(", ")}. Default 512.`],
              ["animate", "1 adds movement to SVG. PNG is a still."],
              ["t", "Seconds into the movement: one still frame, in SVG or PNG."],
              ["<part>", "A variant name of that part, or none where the part is optional."],
              ["<name>Color", "Six hex digits without #, such as ff0000. Any colour, not only the palette."],
              ["seeds", `Sheet only: 1 to ${SHEET_MAX} seeds separated by commas.`],
              ["cols", "Sheet only: 1 to 6 columns. Default up to 4."],
            ].map(([name, value]) => (
              <tr key={name}>
                <td>
                  <code>{name}</code>
                </td>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Responses</h3>
        <table>
          <tbody>
            {[
              ["200", "The image or schema, cached for one day."],
              ["400", "An unknown option, a bad value, size or seed list. The body says which."],
              ["404", "No such style."],
              ["429", "Rate limited. Retry after 60 seconds."],
            ].map(([code, meaning]) => (
              <tr key={code}>
                <td>
                  <code>{code}</code>
                </td>
                <td>{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Examples</h3>
        <p>The editor’s API tab writes these for the avatar you have open.</p>
        {snippets("mood", { seed: "ana", mouth: "grin" }, { type: "svg", size: 256 }).map((e) => (
          <div key={e.name}>
            <p>{e.name}</p>
            <pre>
              <code>{e.code}</code>
            </pre>
          </div>
        ))}

        <h2 id="styles">Styles</h2>
        <p>Each name links to the style’s options. Add <code>animate=1</code> to an SVG link for movement; PNG is a still.</p>
        <div className="gallery">
          {STYLE_IDS.map((id) => (
            <figure key={id}>
              <img src={`/s/${id}.svg?seed=koh`} alt="" width={96} height={96} loading="lazy" />
              <figcaption>
                <a href={`/s/${id}.json`}>{id}</a>
                <span>{ABOUT[id][0]}</span>
                <small>{ABOUT[id][1]}</small>
              </figcaption>
            </figure>
          ))}
        </div>

        <h2 id="reference">Option reference</h2>
        <p>
          <label>
            Style{" "}
            <select value={id} onChange={(e) => navigate({ search: { style: e.target.value as StyleId }, hash: "reference", replace: true, resetScroll: false })}>
              {STYLE_IDS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>{" "}
          <Link to="/create" search={{ style: id }}>
            Open in the editor
          </Link>
        </p>
        <table>
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Values</th>
            </tr>
          </thead>
          <tbody>
            {parts.map((p) => (
              <tr key={p.key}>
                <td>
                  <code>{p.key}</code>
                </td>
                <td>{[...(p.optional ? ["none"] : []), ...p.variants.filter((v) => v !== "none")].join(", ")}</td>
              </tr>
            ))}
            {colors.map((c) => (
              <tr key={c.key}>
                <td>
                  <code>{c.key}</code>
                </td>
                <td>
                  {c.palette.map((hex) => (
                    <span key={hex} className="hex">
                      <i style={{ background: hex }} />
                      {hex.slice(1)}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 id="limits">Limits</h2>
        <ul>
          <li>MCP: 60 requests a minute per IP, 16 KB per request, 10 messages per batch.</li>
          <li>Images: 120 requests a minute per IP. Cached copies load fast.</li>
          <li>Rate limits answer 429 with <code>retry-after: 60</code>.</li>
        </ul>
        <p>
          Source on <a href="https://github.com/a6n-ai/koh">GitHub</a>, AGPL-3.0.
        </p>
      </main>
      <footer className="land-foot">
        <A6nMark size={18} />
        <span>Made by a6n</span>
      </footer>
    </div>
  );
}
