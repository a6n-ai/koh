import { Link, createFileRoute } from "@tanstack/react-router";
import { offered } from "../lib/parts";
import { A6nMark, SiteHead } from "../components/brand";
import { PNG_SIZES, schema, type Family } from "../lib/avatar";
import { TOOLS } from "../lib/mcp";
import { EXPRESSIONS } from "../lib/expressions";
import { OCCASION_NAMES } from "../lib/occasions";
import { ORIGIN } from "../lib/site";

const FAMILIES: [Family, string][] = [
  ["human", "a face"],
  ["ai", "an AI mascot"],
  ["tool", "an object with a face"],
];

const TOC: [string, string][] = [
  ["start", "Quick start"],
  ["mcp", "MCP tools"],
  ["images", "Images"],
  ["parts", "Parts"],
  ["moods", "Expressions"],
  ["occasions", "Occasions"],
  ["colours", "Colours"],
  ["codes", "Share codes"],
  ["limits", "Limits"],
];

const REQUEST = `curl -s ${ORIGIN}/mcp -H 'content-type: application/json' -d '{
  "jsonrpc": "2.0", "id": 1, "method": "tools/call",
  "params": { "name": "create_avatar", "arguments": {
    "family": "human",
    "options": { "hair": "afroBig", "eyewear": "round", "skin": "#b57a4d" },
    "format": "png", "size": 256
  } }
}'`;

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Docs: Personas by a6n" },
      { name: "description", content: "How to make avatars with the koh MCP server and plain image URLs: tools, SVG and PNG links, parts, colours, share codes and limits." },
    ],
  }),
  component: Docs,
});

function Docs() {
  return (
    <div className="land">
      <SiteHead>
        <Link to="/create" search={{ face: undefined }} className="btn primary">
          Create yours
        </Link>
      </SiteHead>
      <main className="docs">
        <h1>Docs</h1>
        <p className="lead">Make faces, AI mascots and tool icons from an AI agent or a plain URL. Free, no sign-up, no key.</p>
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
        <p>Or call it directly. This returns a share code, links, the SVG and an inline PNG:</p>
        <pre>
          <code>{REQUEST}</code>
        </pre>
        <p>
          Agents can also read <a href="/llms.txt">/llms.txt</a> and the <a href="/.well-known/mcp/server-card.json">server card</a>.
        </p>

        <h2 id="mcp">MCP tools</h2>
        <p>Leave a category out and it is picked at random (a face or an AI avatar always gets eyes, nose and mouth). Send <code>"none"</code> to leave one empty. Pass <code>seed</code> to repeat an avatar.</p>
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
              <td><code>/a/&lt;code&gt;.svg?size=512</code></td>
              <td>SVG (also <code>/a/&lt;code&gt;</code>)</td>
            </tr>
            <tr>
              <td><code>/a/&lt;code&gt;.png?size=512</code></td>
              <td>PNG with a transparent background unless the code sets one</td>
            </tr>
            <tr>
              <td><code>/a/&lt;code&gt;.svg?animate=1</code></td>
              <td>The same SVG with a slow bob and a blink (plain CSS, works in an <code>&lt;img&gt;</code> tag, stops for people who prefer reduced motion)</td>
            </tr>
            <tr>
              <td><code>/sheet/&lt;code&gt;,&lt;code&gt;.png?cols=4</code></td>
              <td>Up to 12 avatars on one sheet (also <code>.svg</code>). No names are drawn: add your own</td>
            </tr>
            <tr>
              <td><code>/kit/&lt;code&gt;.zip</code></td>
              <td>Brand kit: the SVG, a PNG at every size, the share code and a README</td>
            </tr>
            <tr>
              <td><code>/og/&lt;code&gt;.png</code></td>
              <td>1200 by 630 social card: the avatar on a soft backdrop. Links to <code>/create?face=&lt;code&gt;</code> use it automatically as the preview image.</td>
            </tr>
            <tr>
              <td><code>/create?face=&lt;code&gt;</code></td>
              <td>The editor, opened on that avatar</td>
            </tr>
          </tbody>
        </table>
        <p>
          Sizes: {PNG_SIZES.join(", ")}. Images are cached for a year and open to any origin, so you can use them in <code>&lt;img&gt;</code> tags. With the MCP tools, <code>format: "png"</code> returns the image itself
          (up to 512 px) next to the JSON; the <code>pngUrl</code> field links every size.
        </p>

        <h2 id="parts">Parts</h2>
        <p>Every category also accepts <code>"none"</code>. Call <code>list_parts</code> for the exact values.</p>
        {FAMILIES.map(([f, what]) => (
          <section key={f}>
            <h3>{f}</h3>
            <p>{what}</p>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Values</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(schema[f]).map(([k, all]) => [k, offered(f, k, all)] as const).map(([k, v]) => (
                  <tr key={k}>
                    <td><code>{k}</code></td>
                    <td>{v.length}: {v.slice(0, 8).join(", ")}{v.length > 8 ? ", …" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}

        <h2 id="moods">Expressions</h2>
        <p>
          <code>expression</code> on <code>create_avatar</code> and <code>edit_avatar</code> sets the eyes, mouth and (on a face) brows to a mood: {EXPRESSIONS.join(", ")}. Options you pass yourself win over the mood.{" "}
          <code>avatar_expressions</code> returns one code per mood for an avatar, plus a sheet of them all. In the editor, use the Expression tab.
        </p>

        <h2 id="occasions">Occasions</h2>
        <p>
          <code>occasion</code> on <code>create_avatar</code>, <code>edit_avatar</code>, <code>avatar_variants</code>, <code>team_sheet</code> and <code>random_avatar</code> dresses an avatar for one of: {OCCASION_NAMES.join(", ")}. For <code>christmas</code> a face gets a Santa hat and beard, an elf hat, reindeer antlers with a red nose, snowflakes or holly; an AI avatar gets a Santa hat, antlers, snow or holly; a tool avatar gets snow or holly. The same seed picks the same look, and options you pass yourself win over it.
        </p>

        <h2 id="colours">Colours</h2>
        <p>
          Human <code>skin</code> and <code>hairFill</code>, AI <code>fill</code> and <code>accent</code>, tool <code>accent</code> and the <code>background</code> take a preset or any <code>#rrggbb</code>. AI and tool fills
          and the background also take gradients <code>grad0</code> to <code>grad7</code>.
        </p>

        <h2 id="codes">Share codes</h2>
        <p>
          A code is a family letter, a background character and one character per option. Colours you pick are stored after a <code>.</code>. Do not edit a code by hand: use <code>edit_avatar</code> to change one and{" "}
          <code>decode_avatar</code> to read one. Codes from older versions keep working.
        </p>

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
