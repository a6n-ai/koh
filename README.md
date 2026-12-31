# koh: Personas by a6n

Hand-drawn line-and-halftone avatars. Build a face, an AI mascot or a tool icon
in a minute, save it as PNG (16 to 2048) or SVG, or share a link that restores
it. Free, no sign-up, and AI agents can make avatars through an MCP server.

**Live:** https://koh.a6n.ai  ·  **Editor:** https://koh.a6n.ai/create  ·  **For agents:** https://koh.a6n.ai/llms.txt

## What you can make
Faces and tool icons in koh's own line-and-halftone style, Koh AI (DiceBear's
CC0 Gaze artwork), plus Lorelei,
Open peeps, Notionists, Critters and Thumbs. Every style is a
[DiceBear style definition](https://github.com/dicebear/schema) drawn by
`@dicebear/core`.

```
/s/<style>.svg?seed=ana          or .png&size=512
/s/<style>.json                  the style's options as JSON Schema
/sheet/<style>.png?seeds=ana,bo  several on one image
/create?style=<style>&seed=ana   the editor
```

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
- `src/lib/styles/koh-face.json`, `koh-tool.json`: koh's own artwork.
- `src/lib/dicebear.ts`: the style list, option checks, drawing and schemas.
- `src/lib/mcp.ts`, `src/routes/mcp.ts`: the MCP server.
- `src/routes/create.tsx`: the editor, built from each style's definition.

## Art
The koh styles are original to this repo, except the tool bodies derived from
[Lucide](https://lucide.dev/license) icons (ISC, Copyright (c) Lucide
Contributors). The other styles are CC0 artwork from
[DiceBear](https://www.dicebear.com/styles/).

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
