import { sql } from 'drizzle-orm';
import { db } from '../database';
import { apiRateLimits } from '../database/schema';

export async function consumeRateLimit(userId: string, scope: string, limit: number, windowSeconds: number) {
  const key = userId + ':' + scope;
  const now = Date.now();
  const resetAt = new Date(now + windowSeconds * 1000);
  const [row] = await db.insert(apiRateLimits).values({
    key, count: 1, resetAt, updatedAt: new Date(now),
  }).onConflictDoUpdate({
    target: apiRateLimits.key,
    set: {
      count: sql`CASE WHEN ${apiRateLimits.resetAt} <= NOW() THEN 1 ELSE ${apiRateLimits.count} + 1 END`,
      resetAt: sql`CASE WHEN ${apiRateLimits.resetAt} <= NOW() THEN ${resetAt} ELSE ${apiRateLimits.resetAt} END`,
      updatedAt: new Date(now),
    },
  }).returning({ count: apiRateLimits.count, resetAt: apiRateLimits.resetAt });
  const retryAfter = Math.max(1, Math.ceil((row.resetAt.getTime() - now) / 1000));
  return { allowed: row.count <= limit, retryAfter, remaining: Math.max(0, limit - row.count) };
}
