import { useEffect, useState } from "react";

// Appears once a screen's worth has scrolled by, on every page.
export function ToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => setShown(scrollY > innerHeight * 0.8);
    check();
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
