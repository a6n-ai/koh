export const SHEET_MAX = 12;
const CELL = 256;
const GAP = 16;

// A grid of avatars on soft tiles, for a "meet the team" row. Each avatar is embedded as its own image,
// so the gradient and pattern ids of one cannot repaint another.
export function sheetSvg(svgs: string[], cols: number): string {
  const c = Math.max(1, Math.min(cols, 6, svgs.length));
  const rows = Math.ceil(svgs.length / c);
  const w = c * CELL + (c + 1) * GAP;
  const h = rows * CELL + (rows + 1) * GAP;
  const tiles = svgs
    .map((svg, i) => {
      const x = GAP + (i % c) * (CELL + GAP);
      const y = GAP + Math.floor(i / c) * (CELL + GAP);
      const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace("<svg ", '<svg width="512" height="512" '))}`;
      return `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="24" fill="#f6f6f6" stroke="#e6e6e6" stroke-width="2"/><image x="${x}" y="${y}" width="${CELL}" height="${CELL}" href="${href}"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/>${tiles}</svg>`;
}
