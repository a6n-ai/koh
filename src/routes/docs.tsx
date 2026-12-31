import { Link, createFileRoute } from "@tanstack/react-router";
import { A6nMark, SiteHead } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, type StyleId } from "../lib/avatar";
import { TOOLS } from "../lib/mcp";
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
  ["images", "Images"],
  ["styles", "Styles"],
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
  head: () => ({
    meta: [
      { title: "Docs: Personas by a6n" },
      { name: "description", content: "How to make avatars with the koh MCP server and plain image URLs: tools, SVG and PNG links, styles and limits." },
    ],
  }),
  component: Docs,
});

function Docs() {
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
          <li><b>Animate</b> adds movement. <b>Copy link</b> shares the exact avatar. <b>Save</b> downloads PNG or SVG.</li>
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
            <p>
              Arguments:{" "}
              {Object.keys(t.inputSchema.properties).map((k, i) => (
                <span key={k}>
                  {i > 0 && ", "}
                  <code>{k}</code>
                  {(t.inputSchema.required as string[]).includes(k) ? "*" : ""}
                </span>
              ))}
            </p>
          </section>
        ))}

        <h2 id="images">Images</h2>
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
        <p>
          Add <code>part=value</code> or <code>nameColor=rrggbb</code> to change a part or colour. Sizes: {PNG_SIZES.join(", ")}. Images are open to any origin, so you can use them in <code>&lt;img&gt;</code> tags.
        </p>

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
