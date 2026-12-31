# koh: Personas by a6n

Hand-drawn line-and-halftone avatars. Build a face, an AI mascot or a tool icon
in a minute, save it as PNG (16 to 2048) or SVG, or share a link that restores
it. Free, no sign-up, and AI agents can make avatars through an MCP server.

**Live:** https://koh.a6n.ai  ·  **Editor:** https://koh.a6n.ai/create  ·  **For agents:** https://koh.a6n.ai/llms.txt

## What you can make
Folk, Kit, Spark, Ink, Crew, Sketch, Sprite,
Pebble, Blob, Orb, Mood and Mono. Add `animate=1` to an SVG link for movement, or `t=2.5` for one frame of it.
The editor exports a loop as PNG frames, WebM (both transparent except for Kit and Mono) or MP4. Every style is a
[DiceBear style definition](https://github.com/dicebear/schema) drawn by koh's
own renderer.

```
/s/<style>.svg?seed=ana          or .png&size=512
/s/<style>.json                  the style's options as JSON Schema
/sheet/<style>.png?seeds=ana,bo  several on one image
/create?style=<style>&seed=ana   the editor
```

The full API and every option of every style are at
[koh.a6n.ai/docs](https://koh.a6n.ai/docs); the editor’s API tab writes the
snippets for the avatar you have open.

## Use it from an AI agent
```sh
claude mcp add --transport http koh https://koh.a6n.ai/mcp
```
Tools: `list_styles`, `list_options`, `create_avatar`, `avatar_variants`,
`team_sheet`. See [`/llms.txt`](https://koh.a6n.ai/llms.txt).

## Build it yourself
TanStack Start app (React, Vite, Cloudflare Workers).

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm typecheck
pnpm test
pnpm build
```

## Where things are
- `src/lib/styles/`: the style definitions.
- `src/lib/avatar.ts`: the style list, option checks and schemas.
- `src/lib/render.ts`: turns a definition into SVG.
- `scripts/build-kit.ts`: writes `kit.json` from Lucide icons.
- `src/lib/mcp.ts`, `src/routes/mcp.ts`: the MCP server.
- `src/routes/create.tsx`: the editor, built from each style's definition.

## Art
Folk and Spark are based on "Jonna" and "Gaze" by
[DiceBear](https://www.dicebear.com/styles/), both CC0 1.0. Kit is built from [Lucide](https://lucide.dev/license)
icons (ISC, Copyright (c) Lucide Contributors). The other styles are CC0 artwork
from DiceBear. Initials are set in
[Geist](https://github.com/vercel/geist-font) (OFL-1.1).

## Licence
The code is [AGPL-3.0-only](LICENSE), like Relay and Realm. Running a modified
copy as a service means publishing your changes. Avatars you make with koh are
yours to use anywhere. The Lucide-derived tool bodies come from Lucide (ISC).

## Hosting and deploys
One Worker named `koh` with the custom domain `koh.a6n.ai` and a KV namespace
`AVATARS` (created on first deploy).

`.github/workflows/ci.yml` runs typecheck, tests, build and a secret scan. After
it passes on main, Cloudflare Workers Builds deploys from the private deploy
repository and smoke-tests the live site. To pause, disable builds for the `koh`
Worker in the Cloudflare dashboard. Roll back with `pnpm exec wrangler rollback`.
