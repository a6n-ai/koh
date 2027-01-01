import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Outline, type OutlineItem } from "@astryxdesign/core/Outline";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { SiteHead } from "../components/brand";
import { SiteFooter } from "../components/site-footer";
import landing from "../landing.css?url";
import { ABOUT, PNG_SIZES, STYLE_IDS, isStyle, loadStyle, type StyleId } from "../lib/avatar";
import { TOOLS } from "../lib/mcp";
import { SHEET_MAX } from "../lib/sheet";
import { snippets } from "../lib/snippets";
import { groundOf, portrait, randomName } from "../lib/face";
import { ORIGIN } from "../lib/site";
import { Rows } from "../components/rows";

const OUTLINE: OutlineItem[] = [
  ["start", "Quick start"],
  ["editor", "Editor"],
  ["seeds", "Seeds"],
  ["mcp", "MCP tools"],
  ["images", "HTTP API"],
  ["styles", "Styles"],
  ["reference", "Option reference"],
  ["limits", "Limits"],
].map(([id, label]) => ({ id, label, level: 2 }));

// The outline stays put while the article scrolls.
const OUTLINE_PANEL = { position: "sticky", top: 0, alignSelf: "start" } as const;
const ADD = `claude mcp add --transport http koh ${ORIGIN}/mcp`;
const PROMPT = `Add the koh avatar MCP server (${ADD}), read ${ORIGIN}/llms.txt, then give every user in this project an avatar, seeded with their user id.`;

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
    const folk = await loadStyle("folk");
    const name = randomName();
    const ground = groundOf(folk, name);
    return { id, parts, colors, ground, art: portrait(folk, { seed: name, ...(ground && { backgroundColor: ground.slice(1) }) }) };
  },
  head: () => ({
    links: [{ rel: "stylesheet", href: landing }, { rel: "canonical", href: `${ORIGIN}/docs` }],
    meta: [
      { property: "og:title", content: "Docs: koh" },
      { title: "Docs: koh" },
      { name: "description", content: "How to make avatars with the koh MCP server and plain image URLs: tools, SVG and PNG links, styles and limits." },
    ],
  }),
  component: Docs,
});

function StyleCard({ id }: { id: StyleId }) {
  const [tab, setTab] = useState("description");
  return (
    <Card padding={0}>
      <VStack gap={0}>
        <Center height={200}>
          <img className="tile-art" src={`/s/${id}.svg?seed=koh`} alt={`${id} avatar`} width={160} height={160} loading="lazy" />
        </Center>
        <Divider />
        <VStack gap={2} padding={3}>
          <HStack justify="between" align="center">
            <Text type="label">{id}</Text>
            <Link href={`/create?style=${id}`}>Open</Link>
          </HStack>
          <TabList aria-label={`${id} details`} value={tab} onChange={setTab} size="sm">
            <Tab value="description" label="Description" />
            <Tab value="code" label="Code" />
          </TabList>
          {tab === "description" ? (
            <VStack gap={1}>
              <Text type="supporting">{ABOUT[id][0]}</Text>
              <Text type="supporting" color="secondary">
                {ABOUT[id][1]}
              </Text>
            </VStack>
          ) : (
            <CodeBlock width="100%" isWrapped code={`<img src="${ORIGIN}/s/${id}.svg?seed=ana">`} />
          )}
        </VStack>
      </VStack>
    </Card>
  );
}

function Docs() {
  const { id, parts, colors, ground, art } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <VStack>
      <a className="skip-link" href="#start">
        Skip to content
      </a>
      <SiteHead>
        <Button label="Create yours" href="/create" variant="primary" />
      </SiteHead>
      <Layout
        height="auto"
        contentWidth={960}
        end={
          <LayoutPanel className="outline-side" isScrollable={false} label="On this page" role="complementary" style={OUTLINE_PANEL}>
            <Outline items={OUTLINE} />
          </LayoutPanel>
        }
        content={
          <LayoutContent role="main" isScrollable={false} padding={4}>
        <VStack as="main" gap={4}>
          <div className="docs-hero" style={{ "--ground": ground } as CSSProperties}>
            <div>
              <h1>Docs</h1>
              <Text type="large" display="block">Make faces, initials, icons, mascots and more from an AI agent or a plain URL. Free, no sign-up, no key.</Text>
            </div>
            <img src={art} alt="" width={240} height={240} />
          </div>
          <div className="outline-top">
            <Outline items={OUTLINE} />
          </div>
          <Card variant="muted">
            <VStack gap={2}>
              <Text type="label">Set it up with your agent</Text>
              <CodeBlock width="100%" isWrapped hasLanguageLabel={false} code={PROMPT} />
            </VStack>
          </Card>

          <Heading level={2} id="start">Quick start</Heading>
          <Text type="body" weight="bold">Step 1: Add the server to your agent</Text>
          <Text color="secondary">It speaks stateless JSON-RPC over POST at <Code>{ORIGIN}/mcp</Code>.</Text>
          <CodeBlock width="100%" isWrapped code={ADD} />
          <Text type="body" weight="bold">Step 2: Or call it directly</Text>
          <Text color="secondary">This returns links, the SVG and an inline PNG.</Text>
          <CodeBlock width="100%" code={REQUEST} />
          <Text type="body" weight="bold">Step 3: Or just use an image URL</Text>
          <CodeBlock width="100%" isWrapped code={`<img src="${ORIGIN}/s/folk.svg?seed=ana">`} />
          <Text>
            Agents can also read <Link hasUnderline href="/llms.txt" target="_blank">/llms.txt</Link> and the <Link hasUnderline href="/.well-known/mcp/server-card.json" target="_blank">server card</Link>.
          </Text>

          <Divider />
          <Heading level={2} id="editor">Editor</Heading>
          <List listStyle="disc">
            <ListItem label={<Text display="block" textWrap="wrap">Pick a style at the top left.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Looks are presets. They change the expression or colours and keep your seed.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Colours and Parts change one thing at a time. Reset returns to what the seed chose.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Shuffle picks a new seed. Name or seed takes your own.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Animate moves the eyes, mouth and head. Copy link shares the exact avatar. Pick a format and a size, then Download.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">For video editors, the video formats make one seamless loop: PNG frames (.zip) for Premiere, DaVinci Resolve or After Effects, transparent WebM for HyperFrames, and MP4 for everything else. PNG frames and WebM are transparent, except Kit and Mono, which keep their background. MP4 always has one.</Text>} />
            <ListItem label={<Text display="block" textWrap="wrap">Cmd or Ctrl with Z undoes.</Text>} />
          </List>

          <Divider />
          <Heading level={2} id="seeds">Seeds</Heading>
          <Text>
            A seed is any text up to 64 characters, such as a name, an email or a user id. The same style and seed always draw the same avatar, so you can store the URL and nothing else. <Code>mono</Code> writes the seed’s initials. To fix one thing and let the seed choose the rest, add it to the URL:
          </Text>
          <CodeBlock width="100%" isWrapped code={`<img src="${ORIGIN}/s/mood.svg?seed=ana&mouth=grin&animate=1">`} />
          <Text>A seed is visible in the URL, so pass an id if you would rather not share a name or email.</Text>

          <Divider />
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

          <Divider />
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

          <Divider />
          <Heading level={2} id="styles">Styles</Heading>
          <Text>Open a style in the editor, or take its code. Add <Code>animate=1</Code> to an SVG link for movement; PNG is a still.</Text>
          <Grid columns={{ minWidth: 240 }} gap={4}>
            {STYLE_IDS.map((id) => (
              <StyleCard key={id} id={id} />
            ))}
          </Grid>

          <Divider />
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

          <Divider />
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
          </LayoutContent>
        }
      />
      <div className="land" style={{ "--ground": ground } as CSSProperties}>
        <div className="take slim">
          <SiteFooter art={art} />
        </div>
      </div>
    </VStack>
  );
}
