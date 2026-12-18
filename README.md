# koh

Face changer: create avatars

# a6n avatar generator

Local modular avatar generator — original a6n parts, system inspired by
modular portrait makers (shuffle + customise + export), no copied artwork.

TanStack Start app (React, Vite, Cloudflare Workers).

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm typecheck
pnpm test
pnpm build
```

The avatar parts live in `src/lib/parts.ts` (ported unchanged from the first
single-file version); `src/lib/avatar.ts` is the typed API; the UI is
`src/routes/index.tsx`.

## Modes
- **Trio** (default): human + AI + tool row for posts, export 1536×512.
- **Human / AI / Tool**: single avatar, export 1024×1024 PNG or SVG.

## Style (matched to the first After Hours post)
- Human: halftone black-and-white only (no skin/hair colour), white face,
  big ears, long diagonal nose, tiny offset mouth, halftone hair/beard.
- AI: vibrant saturated shape, thick ink outline, big dot eyes, slash
  nose, no mouth, sticker overlapping the top-right corner (white halo).
- Tool: white tilted object with close dot eyes, no mouth, on a vibrant
  circle.

## Modular parts
- Human: hair (9 — curly/spiky/bob/braids/bun/wavy/buzz/turban/bald),
  eyes, brows, nose (long/seven/diagonal), mouth, eyewear, facial hair,
  accessory.
- AI: shape (8 — square/arch/blob/hexagon/pill/triangle/circle/diamond),
  vibrant colour, eyes, sticker (star/leaf/gear/bolt/heart/crown/moon/chat).
- Tool: object (13), vibrant circle colour, eyes.

Shuffle is seed-based: same seed always gives the same trio. Background:
transparent (alpha PNG), white, pastels, ultraviolet, ink. Copy config
exports the JSON part selection for reuse in post scripts.

## Hosting
`wrangler.jsonc` is set up for Cloudflare Workers; no route or custom domain
yet (planned: `avatar.a6n.ai`).
