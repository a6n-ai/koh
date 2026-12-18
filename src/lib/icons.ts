const wrap = (inner: string) =>
  `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const dot = (x: number, y: number, r = 1.7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

export const ICONS: Record<string, string> = {
  skin: wrap([[14, 5], [8, 9], [20, 9], [5, 15], [14, 13], [23, 15], [9, 21], [19, 21], [14, 24]].map(([x, y]) => dot(x, y)).join("")),
  eyes: wrap(`<path d="M3 14 Q14 4 25 14"/>${dot(14, 14, 3.4)}`),
  brows: wrap('<path d="M3 17 Q13 6 25 15"/>'),
  eyewear: wrap('<circle cx="8" cy="14" r="4.5"/><circle cx="20" cy="14" r="4.5"/><path d="M12.5 14 H15.5"/>'),
  nose: wrap('<path d="M16 4 L11 22 H18"/>'),
  mouth: wrap('<path d="M5 11 Q14 23 23 11"/>'),
  hair: wrap('<path d="M4 22 V12 Q4 5 14 5 Q24 5 24 12 V22 M9 9 V22 M14 7 V22 M19 9 V22"/>'),
  accessory: wrap('<path d="M14 3 L17 11 L25 14 L17 17 L14 25 L11 17 L3 14 L11 11Z"/>'),
};
