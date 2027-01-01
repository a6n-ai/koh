import { Button } from "@astryxdesign/core/Button";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { createFileRoute } from "@tanstack/react-router";
import { SiteFoot, SiteHead } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, isStyle, loadStyle, type StyleId } from "../lib/avatar";
import { TOOLS } from "../lib/mcp";
import { SHEET_MAX } from "../lib/sheet";
import { snippets } from "../lib/snippets";
import { ORIGIN } from "../lib/site";
import { Rows } from "../components/rows";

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
    <VStack>
      <SiteHead>
        <Button label="Create yours" href="/create" variant="primary" />
      </SiteHead>
      <Layout height="auto" contentWidth={760} padding={6} content={<LayoutContent>
        <VStack gap={4}>
          <Heading level={1}>Docs</Heading>
          <Text type="large" color="secondary">Make faces, initials, icons, mascots and more from an AI agent or a plain URL. Free, no sign-up, no key.</Text>
          <HStack as="nav" gap={4} wrap="wrap" aria-label="On this page">
            {TOC.map(([id, label]) => (
              <Link key={id} href={`#${id}`}>{label}</Link>
            ))}
          </HStack>

          <Heading level={2} id="start">Quick start</Heading>
          <Text>Add the server to your agent. It speaks stateless JSON-RPC over POST at <Code>{ORIGIN}/mcp</Code>.</Text>
          <CodeBlock width="100%" code={`claude mcp add --transport http koh ${ORIGIN}/mcp`} />
          <Text>Or call it directly. This returns links, the SVG and an inline PNG:</Text>
          <CodeBlock width="100%" code={REQUEST} />
          <Text>
            Agents can also read <Link hasUnderline href="/llms.txt" target="_blank">/llms.txt</Link> and the <Link hasUnderline href="/.well-known/mcp/server-card.json" target="_blank">server card</Link>.
          </Text>

          <Heading level={2} id="editor">Editor</Heading>
          <List listStyle="disc">
            <ListItem label={<Text display="block" textWrap="wrap">Pick a style at the top left.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Looks are presets. They change the expression or colours and keep your seed.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Colours and Parts change one thing at a time. Reset returns to what the seed chose.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Shuffle picks a new seed. Name or seed takes your own.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Animate moves the eyes, mouth and head. Copy link shares the exact avatar. Save downloads PNG or SVG.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">For video editors, Save also makes one seamless loop: PNG frames (.zip) for Premiere, DaVinci Resolve or After Effects, transparent WebM for HyperFrames, and MP4 for everything else. PNG frames and WebM are transparent, except Kit and Mono, which keep their background. MP4 always has one.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Cmd or Ctrl with Z undoes.</Text>} />
          </List>

          <Heading level={2} id="seeds">Seeds</Heading>
          <Text>
            A seed is any text up to 64 characters, such as a name, an email or a user id. The same style and seed always draw the same avatar, so you can store the URL and nothing else. <Code>mono</Code> writes the seed’s initials. To fix one thing and let the seed choose the rest, add it to the URL:
          </Text>
          <CodeBlock width="100%" isWrapped code={`<img src="${ORIGIN}/s/mood.svg?seed=ana&mouth=grin&animate=1">`} />
          <Text>A seed is visible in the URL, so pass an id if you would rather not share a name or email.</Text>

          <Heading level={2} id="mcp">MCP tools</Heading>
          <Text>Parts you leave out follow the seed, so the same seed repeats an avatar.</Text>
          {TOOLS.map((t) => (
            <VStack key={t.name} gap={2}>
              <Heading level={3}>{t.name}</Heading>
              <Text>{t.description}</Text>
              {Object.keys(t.inputSchema.properties).length > 0 && (
                <Rows
                  head={["Argument", "Type", "Required"]}
                  rows={Object.entries(t.inputSchema.properties as Record<string, { type: string }>).map(([k, v]) => [<Code>{k}</Code>, v.type, (t.inputSchema.required as string[]).includes(k) ? "yes" : "no"])}
                />
              )}
            </VStack>
          ))}

          <Heading level={2} id="images">HTTP API</Heading>
          <Text>Every endpoint is a <Code>GET</Code>, needs no key, and allows any origin.</Text>
          <Rows
            head={["URL", "Returns"]}
            rows={[
              [<Code>{"/s/<style>.svg?seed=ana"}</Code>, "SVG"],
              [<Code>{"/s/<style>.png?seed=ana&size=512"}</Code>, "PNG"],
              [<Code>{"/s/<style>.json"}</Code>, "JSON Schema of the style’s parts and colours"],
              [<Code>{"/sheet/<style>.png?seeds=ana,bo"}</Code>, "Up to 12 avatars on one sheet (also .svg)"],
              [<Code>{"/create?style=<style>&seed=ana"}</Code>, "The editor, opened on that avatar"],
            ]}
          />
          <Heading level={3}>Query parameters</Heading>
          <Rows
            head={["Name", "Value"]}
            rows={[
              ["seed", "Any text up to 64 characters."],
              ["size", `${PNG_SIZES.join(", ")}. Default 512.`],
              ["animate", "1 adds movement to SVG. PNG is a still."],
              ["t", "Seconds into the movement: one still frame, in SVG or PNG."],
              ["<part>", "A variant name of that part, or none where the part is optional."],
              ["<name>Color", "Six hex digits without #, such as ff0000. Any colour, not only the palette."],
              ["seeds", `Sheet only: 1 to ${SHEET_MAX} seeds separated by commas.`],
              ["cols", "Sheet only: 1 to 6 columns. Default up to 4."],
            ].map(([name, value]) => [<Code>{name}</Code>, value])}
          />
          <Heading level={3}>Responses</Heading>
          <Rows
            head={["Status", "Meaning"]}
            rows={[
              ["200", "The image or schema, cached for one day."],
              ["400", "An unknown option, a bad value, size or seed list. The body says which."],
              ["404", "No such style."],
              ["429", "Rate limited. Retry after 60 seconds."],
            ].map(([code, meaning]) => [<Code>{code}</Code>, meaning])}
          />
          <Heading level={3}>Examples</Heading>
          <Text>The editor’s API tab writes these for the avatar you have open.</Text>
          {snippets("mood", { seed: "ana", mouth: "grin" }, { type: "svg", size: 256 }).map((e) => (
            <CodeBlock key={e.name} title={e.name} width="100%" isWrapped hasLanguageLabel={false} code={e.code} />
          ))}

          <Heading level={2} id="styles">Styles</Heading>
          <Text>Each name links to the style’s options. Add <Code>animate=1</Code> to an SVG link for movement; PNG is a still.</Text>
          <Grid columns={{ minWidth: 150 }} gap={4}>
            {STYLE_IDS.map((id) => (
              <VStack key={id} gap={1}>
                <img className="tile-art" src={`/s/${id}.svg?seed=koh`} alt="" width={96} height={96} loading="lazy" />
                <Link hasUnderline href={`/s/${id}.json`} target="_blank">{id}</Link>
                <Text type="supporting">{ABOUT[id][0]}</Text>
                <Text type="supporting" color="secondary">{ABOUT[id][1]}</Text>
              </VStack>
            ))}
          </Grid>

          <Heading level={2} id="reference">Option reference</Heading>
          <HStack gap={3} align="center">
            <Selector label="Style" isLabelHidden options={[...STYLE_IDS]} value={id} onChange={(s) => navigate({ search: { style: s as StyleId }, hash: "reference", replace: true, resetScroll: false })} />
            <Link href={`/create?style=${id}`}>Open in the editor</Link>
          </HStack>
          <Rows
            head={["Parameter", "Values"]}
            rows={[
              ...parts.map((p) => [<Code>{p.key}</Code>, [...(p.optional ? ["none"] : []), ...p.variants.filter((v) => v !== "none")].join(", ")]),
              ...colors.map((c) => [
                <Code>{c.key}</Code>,
                <HStack gap={2} wrap="wrap">
                  {c.palette.map((hex) => (
                    <HStack key={hex} gap={1} align="center">
                      <i className="hex" style={{ background: hex }} />
                      <Text type="code">{hex.slice(1)}</Text>
                    </HStack>
                  ))}
                </HStack>,
              ]),
            ]}
          />

          <Heading level={2} id="limits">Limits</Heading>
          <List listStyle="disc">
            <ListItem label={<Text display="block" textWrap="wrap">MCP: 60 requests a minute per IP, 16 KB per request, 10 messages per batch.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Images: 120 requests a minute per IP. Cached copies load fast.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Rate limits answer 429 with retry-after: 60.</Text>} />
          </List>
          <Text>
            Source on <Link hasUnderline href="https://github.com/a6n-ai/koh">GitHub</Link>, AGPL-3.0.
          </Text>
        </VStack>
      </LayoutContent>} />
      <SiteFoot />
    </VStack>
  );
}
