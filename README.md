# koh

Face changer: create avatars

# a6n avatar generator

Local modular avatar generator — original a6n parts, system inspired by
modular portrait makers (shuffle + customise + export), no copied artwork.

Open `index.html` in a browser (no build, no server needed), or serve:

```sh
python3 -m http.server 8765
# http://localhost:8765
```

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
Static single file, source in repo `a6n-ai/koh`. Next: Cloudflare
Pages/Workers Static Assets + custom domain `avatar.a6n.ai`.
