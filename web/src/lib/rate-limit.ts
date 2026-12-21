import { NextRequest, NextResponse } from "next/server";

// Best-effort in-memory fixed-window limiter (per serverless instance). It stops casual
// brute force and runaway clients; it is not a substitute for an edge/WAF limit.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientKey(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || request.headers.get("x-real-ip") || "unknown").trim();
}

/** Returns a 429 response when the limit is exceeded, otherwise null. */
export function rateLimit(key: string, max: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  b.count += 1;
  if (b.count > max) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((b.resetAt - now) / 1000)) } },
    );
  }
  return null;
}

export function resetRateLimits() {
  buckets.clear();
}
