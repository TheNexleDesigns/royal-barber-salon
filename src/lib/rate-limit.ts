// Simple in-memory rate limiter. Good enough for a single-instance deploy
// or local dev, but Vercel can spin up multiple serverless instances, each
// with its own memory — so this won't catch abuse spread across instances
// in production. For real protection at scale, swap this for Upstash Redis
// (`@upstash/ratelimit`) or Vercel's built-in Firewall rate limiting rules.

const attempts = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = attempts.get(key);

  if (!record || now > record.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (record.count >= maxAttempts) {
    return { allowed: false, retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000) };
  }

  record.count++;
  return { allowed: true };
}
