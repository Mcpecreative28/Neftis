import { and, eq, gte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ranges = {
  "1d": { days: 1, hours: 24 },
  "7d": { days: 7, hours: 168 },
  "14d": { days: 14, hours: 336 },
  "30d": { days: 30, hours: 720 },
  "1y": { days: 365, hours: 8760 },
} as const;

export async function GET(request: Request) {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Masuk terlebih dahulu." }, { status: 401 });

  const requested = new URL(request.url).searchParams.get("range") ?? "14d";
  const range = Object.hasOwn(ranges, requested) ? requested as keyof typeof ranges : "14d";
  const config = ranges[range];
  const since = new Date(Date.now() - config.hours * 60 * 60 * 1000);

  try {
    const [{ db }, { usageEvents }] = await Promise.all([
      import("@/lib/database"),
      import("@/lib/database/schema"),
    ]);
    const bucket = range === "1d"
      ? sql`date_trunc('hour', ${usageEvents.createdAt} at time zone 'UTC')`
      : sql`date_trunc('day', ${usageEvents.createdAt} at time zone 'UTC')`;
    const [series, lifetimeRows, connectorRows] = await Promise.all([
      db.select({
        bucket: sql<string>`to_char(${bucket}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
        inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::bigint`,
        outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::bigint`,
        requests: sql<number>`count(*)::int`,
        estimatedRequests: sql<number>`count(*) filter (where ${usageEvents.usageSource} = 'estimated')::int`,
      }).from(usageEvents)
        .where(and(eq(usageEvents.userId, session.user.id), gte(usageEvents.createdAt, since)))
        .groupBy(bucket)
        .orderBy(bucket),
      db.select({
        inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::bigint`,
        outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::bigint`,
        requests: sql<number>`count(*)::int`,
        estimatedRequests: sql<number>`count(*) filter (where ${usageEvents.usageSource} = 'estimated')::int`,
      }).from(usageEvents).where(eq(usageEvents.userId, session.user.id)),
      db.select({
        connectionId: usageEvents.connectionId,
        connectionName: usageEvents.connectionName,
        connectionHost: usageEvents.connectionHost,
        provider: usageEvents.provider,
        inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::bigint`,
        outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::bigint`,
        requests: sql<number>`count(*)::int`,
        estimatedRequests: sql<number>`count(*) filter (where ${usageEvents.usageSource} = 'estimated')::int`,
      }).from(usageEvents)
        .where(eq(usageEvents.userId, session.user.id))
        .groupBy(usageEvents.connectionId, usageEvents.connectionName, usageEvents.connectionHost, usageEvents.provider)
        .orderBy(sql`sum(${usageEvents.inputTokens} + ${usageEvents.outputTokens}) desc`),
    ]);
    return NextResponse.json({
      range,
      series,
      lifetime: lifetimeRows[0] ?? { inputTokens: 0, outputTokens: 0, requests: 0, estimatedRequests: 0 },
      byConnection: connectorRows.map((item) => ({ ...item, connectionName: item.connectionName ?? "Koneksi lama" })),
    });
  } catch (error) {
    console.error("[neftis-ai] Usage analytics query failed", error);
    return NextResponse.json({ error: "Statistik pemakaian belum dapat dibaca dari database." }, { status: 503 });
  }
}
