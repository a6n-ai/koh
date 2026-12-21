export const CARD = { width: 1200, height: 630 };

// Wraps a share-code SVG (512 square or the trio) in a 1200x630 social card: soft backdrop, white disc, avatar centred.
export function cardSvg(svg: string): string {
  const inner = svg.replace(/<svg [^>]*>/, '<svg x="340" y="55" width="520" height="520" viewBox="0 0 512 512">');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}" width="${CARD.width}" height="${CARD.height}">` +
    `<rect width="${CARD.width}" height="${CARD.height}" fill="#f1eefe"/>` +
    `<circle cx="600" cy="315" r="270" fill="#fff" stroke="#d9d2f7" stroke-width="3"/>` +
    inner +
    `</svg>`
  );
}
