const wrap = (inner: string) =>
  `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const dot = (x: number, y: number, r = 1.7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

export const ICONS: Record<string, string> = {
  skin: wrap([[14, 5], [8, 9], [20, 9], [5, 15], [14, 13], [23, 15], [9, 21], [19, 21], [14, 24]].map(([x, y]) => dot(x, y)).join("")),
  ears: wrap('<path d="M9 6 C17 3 23 8 22 14 C21 20 16 22 14 25"/><path d="M12 10 C16 9 18 12 17 15"/>'),
  eyes: wrap(`<path d="M3 14 Q14 4 25 14"/>${dot(14, 14, 3.4)}`),
  brows: wrap('<path d="M3 17 Q13 6 25 15"/>'),
  eyewear: wrap('<circle cx="8" cy="14" r="4.5"/><circle cx="20" cy="14" r="4.5"/><path d="M12.5 14 H15.5"/>'),
  nose: wrap('<path d="M16 4 L11 22 H18"/>'),
  spacing: wrap(dot(8,14,3)+dot(20,14,3)),
  pose: wrap('<g transform="rotate(14 14 14)"><ellipse cx="14" cy="13" rx="7" ry="9"/>'+dot(11.5,12,1.4)+dot(16.5,12,1.4)+'</g>'),
  mouth: wrap('<path d="M5 11 Q14 23 23 11"/>'),
  hair: wrap('<path d="M4 22 V12 Q4 5 14 5 Q24 5 24 12 V22 M9 9 V22 M14 7 V22 M19 9 V22"/>'),
  accessory: wrap('<path d="M14 3 L17 11 L25 14 L17 17 L14 25 L11 17 L3 14 L11 11Z"/>'),
  shape: wrap('<path d="M7 24 V13 Q7 4 14 4 Q21 4 21 13 V24Z"/>'),
  fill: wrap([[9, 9], [14, 7], [19, 9], [7, 14], [14, 13], [21, 14], [9, 19], [14, 20], [19, 19]].map(([x, y]) => dot(x, y)).join("")),
  top: wrap('<path d="M14 24 V10"/><circle cx="14" cy="6" r="3"/>'),
  side: wrap('<path d="M5 15 V13 Q5 4 14 4 Q23 4 23 13 V15"/><rect x="3" y="14" width="5" height="9" rx="2"/><rect x="20" y="14" width="5" height="9" rx="2"/>'),
  extra: wrap('<path d="M14 3 L17 11 L25 14 L17 17 L14 25 L11 17 L3 14 L11 11Z"/>'),
  accent: wrap('<circle cx="14" cy="14" r="9"/>'),
  object: wrap('<rect x="5" y="9" width="18" height="14" rx="3"/><path d="M10 9 V6 H18 V9"/>'),
};
