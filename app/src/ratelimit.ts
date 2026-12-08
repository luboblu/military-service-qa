// Exact per-IP sliding-window limit (AIA: 每個 IP 每 60 秒最多 15 次).
// One Durable Object instance per IP keeps the timestamps; Cloudflare's built-in
// rate-limit binding is intentionally approximate, so it let bursts through.
import { DurableObject } from "cloudflare:workers";

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX = 15;

export class RateLimiter extends DurableObject {
  private hits: number[] = [];

  async check(): Promise<{ ok: boolean; retryAfter: number }> {
    const now = Date.now();
    this.hits = this.hits.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (this.hits.length >= RATE_LIMIT_MAX) {
      return { ok: false, retryAfter: Math.ceil((RATE_LIMIT_WINDOW_MS - (now - this.hits[0])) / 1000) };
    }
    this.hits.push(now);
    return { ok: true, retryAfter: 0 };
  }
}
