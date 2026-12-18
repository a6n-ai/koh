import { env } from "cloudflare:workers";

type Limiter = { limit(opts: { key: string }): Promise<{ success: boolean }> };

// Cloudflare's rate limit binding counts per data centre, so this is a coarse guard against floods, not an exact quota.
// No binding (local dev, tests) means no limit.
export async function overLimit(name: "MCP_LIMIT" | "RENDER_LIMIT", request: Request): Promise<boolean> {
  const limiter = (env as Record<string, unknown>)[name] as Limiter | undefined;
  if (!limiter) return false;
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  return !(await limiter.limit({ key: `${name}:${ip}` })).success;
}
