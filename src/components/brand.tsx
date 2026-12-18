// The a6n mark from the a6n site (aether/src/components/Mark.astro): three nested rings.
export function A6nMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className="a6n-mark">
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
        <circle cx="32" cy="32" r="26" />
        <circle cx="21" cy="32" r="15" />
        <circle cx="28.8" cy="32" r="7.2" />
      </g>
    </svg>
  );
}
