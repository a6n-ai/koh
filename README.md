# koh

Face changer: build a portrait from a set of line-and-halftone parts, then
save it as PNG or SVG, or share a link that restores the exact face.

TanStack Start app (React, Vite, Cloudflare Workers).

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm typecheck
pnpm test
pnpm build
```

## The editor
Eight categories, in this order: Skin, Eyes, Brows, Eyewear, Nose, Mouth, Hair
(three fills and Short / Long / Covered filters), Accessory. The head shape is
fixed. Mouth includes facial hair, so a beard can never stack on a moustache.

`?face=<code>` stores every choice: a family letter, a background letter, then
one base-36 character per option. A bad code falls back to the defaults.

## Where things are
- `src/lib/human.ts`: every human part. Each feature draws inside its own zone
  (hair y<=204, brows 204-228, eyes and eyewear 239-309, nose 316-356, mouth
  366-410) so features never touch.
- `src/lib/parts.ts`: AI and tool avatars from the first single-file version
  (not shown in the editor for now) and the shared halftone patterns.
- `src/lib/avatar.ts`: the typed API (state, share code, SVG, export).
- `src/routes/index.tsx`: the editor.
- `test/layout.test.ts`: rasterises every option and checks it stays in its
  zone and keeps a 3px gap from the features it must not touch.
- `test/sheet.test.ts`: `KOH_SHEET=<dir> pnpm test test/sheet.test.ts` writes
  contact sheets of every part for eyeballing.

## Art
All artwork is original to this repo (drawn in the halftone style of the first
version). It is not copied from Notion Faces or any other library.

## Hosting
`wrangler.jsonc` is set up for Cloudflare Workers; no route or custom domain
yet (planned: `avatar.a6n.ai`).
