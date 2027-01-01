import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TopNav } from "@astryxdesign/core/TopNav";
import { useEffect, useState } from "react";
// The a6n mark from the a6n site (aether/src/components/Mark.astro): three nested rings.
export function A6nMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className="a6n-mark">
      <g fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinejoin="round">
        <circle cx="32" cy="32" r="26" />
        <circle cx="21" cy="32" r="15" />
        <circle cx="28.8" cy="32" r="7.2" />
      </g>
    </svg>
  );
}

// koh's mark is a Spark avatar, a new one each visit. The seed is kept while you move between pages.
let visit: string | undefined;
const markUrl = (seed: string) => `/s/spark.svg?seed=${seed}`;
export function KohMark({ size = 32 }: { size?: number }) {
  const [seed, setSeed] = useState(visit ?? "koh");
  useEffect(() => {
    visit ??= Math.random().toString(36).slice(2, 8);
    setSeed(visit);
    document.querySelector('link[rel="icon"]')?.setAttribute("href", markUrl(visit));
  }, []);
  return <img className="koh-mark" src={markUrl(seed)} width={size} height={size} alt="" />;
}

export const Brand = () => (
  <Link href="/" label="a6n koh home" className="brand">
    <HStack as="span" gap={2} align="center">
      <KohMark />
      <span className="brand-name">koh</span>
    </HStack>
  </Link>
);

export const SiteHead = ({ children }: { children?: React.ReactNode }) => <TopNav label="Site" heading={<Brand />} endContent={children} />;

export const SiteFoot = () => (
  <HStack gap={2} justify="center" align="center" padding={6}>
    <A6nMark size={18} />
    <Text type="supporting" color="secondary">
      Made by a6n
    </Text>
  </HStack>
);

export const CLOSE = "M6 6l12 12M18 6 6 18";
export const UNDO = "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3";
export const REDO = "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3";

export const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
