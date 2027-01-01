import { useEffect, useState } from "react";

// Appears when the reader scrolls back up, so it never sits on text being read downwards.
export function ToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const check = () => {
      if (Math.abs(scrollY - last) < 4 && scrollY > 0) return;
      setShown(scrollY < last && scrollY > innerHeight * 0.8);
      last = scrollY;
    };
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);
  if (!shown) return null;
  return (
    <button type="button" className="to-top" aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
