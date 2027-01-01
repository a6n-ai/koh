import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { useRouter } from "@tanstack/react-router";
import { type AnchorHTMLAttributes, forwardRef, type MouseEvent, type ReactNode } from "react";

// Astryx links carry an href. A plain click goes through the router; the rest stay the browser's.
const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function RouterLink({ href, onClick, target, children, ...rest }, ref) {
  const router = useRouter();
  function follow(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (!href?.startsWith("/") || target || rest.download !== undefined || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    router.history.push(href);
  }
  return (
    <a ref={ref} href={href} target={target} onClick={follow} {...rest}>
      {children}
    </a>
  );
});

export const Providers = ({ children }: { children: ReactNode }) => (
  <Theme theme={neutralTheme} mode="light">
    <LinkProvider component={RouterLink}>{children}</LinkProvider>
  </Theme>
);
