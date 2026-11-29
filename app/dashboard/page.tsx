import Link from "next/link";
import { and, eq, gte, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";

type UsageDay = { day: string; inputTokens: number; outputTokens: number; requests: number };
type UsageTotals = { inputTokens: number; outputTokens: number; requests: number };
type UsageSummary = { days: UsageDay[]; lifetime: UsageTotals };

async function readUsage(userId: string): Promise<UsageSummary> {
  try {
    const [{ db }, { usageEvents }] = await Promise.all([
      import("@/lib/database"),
      import("@/lib/database/schema"),
    ]);
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 13);
    since.setUTCHours(0, 0, 0, 0);
    const dayBucket = sql`date_trunc('day', ${usageEvents.createdAt} at time zone 'UTC')`;
    const [days, lifetimeRows] = await Promise.all([
      db.select({
        day: sql<string>`to_char(${dayBucket}, 'YYYY-MM-DD')`,
        inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::int`,
        outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::int`,
        requests: sql<number>`count(*)::int`,
      }).from(usageEvents)
        .where(and(eq(usageEvents.userId, userId), gte(usageEvents.createdAt, since)))
        .groupBy(dayBucket)
        .orderBy(dayBucket),
      db.select({
        inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::int`,
        outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::int`,
        requests: sql<number>`count(*)::int`,
      }).from(usageEvents)
        .where(eq(usageEvents.userId, userId)),
    ]);
    return {
      days,
      lifetime: lifetimeRows[0] ?? { inputTokens: 0, outputTokens: 0, requests: 0 },
    };
  } catch (error) {
    console.error("[neftis-dashboard] Usage history unavailable", error);
    return { days: [], lifetime: { inputTokens: 0, outputTokens: 0, requests: 0 } };
  }
}

export default async function DashboardPage() {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/login?next=/dashboard");

  const firstName = session.user.name?.trim().split(/\\s+/)[0] || "Pengguna";
  const usage = await readUsage(session.user.id);
  const usageByDay = new Map(usage.days.map((row) => [row.day, row]));
  const daily = Array.from({ length: 14 }, (_, index) => {
    const day = new Date();
    day.setUTCDate(day.getUTCDate() - (13 - index));
    day.setUTCHours(0, 0, 0, 0);
    const key = day.toISOString().slice(0, 10);
    const row = usageByDay.get(key);
    const tokens = (row?.inputTokens ?? 0) + (row?.outputTokens ?? 0);
    return {
      key,
      label: new Date(`${key}T00:00:00Z`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", timeZone: "UTC" }),
      tokens,
    };
  });
  const inputTotal = usage.lifetime.inputTokens;
  const outputTotal = usage.lifetime.outputTokens;
  const requestTotal = usage.lifetime.requests;
  const totalTokens = inputTotal + outputTotal;
  const maxTokens = Math.max(1, ...daily.map((item) => item.tokens));
  const chartPoints = daily.map((item, index) => (
    `${24 + index * 52},${164 - (item.tokens / maxTokens) * 132}`
  )).join(" ");

  return (
    <main className="account-dashboard">
      <header className="account-dashboard-top">
        <Link href="/" className="account-dashboard-brand"><span>N</span> NEFTIS</Link>
        <nav aria-label="Account navigation">
          <Link href="/">Jelajahi Neftis</Link>
          <Link href="/profile">Profil</Link>
        </nav>
      </header>

      <section className="account-dashboard-hero">
        <div>
          <span className="account-eyebrow">PERSONAL WORKSPACE / OVERVIEW</span>
          <h1>Selamat datang,<br /><em>{firstName}.</em></h1>
          <p>Ruang pribadi untuk mengelola aktivitas, koneksi AI, dan preferensi Neftis.</p>
        </div>
        <div className="account-dashboard-orbit" aria-hidden="true"><span>N</span></div>
      </section>

      <section className="account-identity">
        <div className="account-avatar">{firstName.slice(0, 1).toUpperCase()}</div>
        <div><strong>{session.user.name || "Neftis member"}</strong><span>{session.user.email}</span></div>
        <span className="account-status">SIGNED IN</span>
      </section>

      <section className="account-usage-panel" aria-labelledby="account-usage-title">
        <div className="account-usage-heading">
          <div><span className="account-eyebrow">AI ACTIVITY / LIFETIME</span><h2 id="account-usage-title">Pemakaian token</h2><p>Akumulasi sepanjang penggunaan akun · Grafik 14 hari terakhir</p></div>
          <strong>{totalTokens.toLocaleString("id-ID")} <small>token</small></strong>
        </div>
        <div className="account-usage-chart">
          <svg viewBox="0 0 744 190" role="img" aria-label="Grafik penggunaan token selama 14 hari terakhir">
            <defs>
              <linearGradient id="usage-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#b9c8ff" stopOpacity=".32" />
                <stop offset="100%" stopColor="#b9c8ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[32, 76, 120, 164].map((y) => <line key={y} x1="24" x2="720" y1={y} y2={y} stroke="currentColor" opacity=".12" strokeDasharray="3 7" />)}
            <polygon points={`24,164 ${chartPoints} 700,164`} fill="url(#usage-area)" />
            <polyline points={chartPoints} fill="none" stroke="#c4d0ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {daily.map((item, index) => <circle key={item.key} cx={24 + index * 52} cy={164 - (item.tokens / maxTokens) * 132} r="3.5" fill="#e8edff" stroke="#8fa4ff" strokeWidth="2"><title>{item.label}: {item.tokens.toLocaleString("id-ID")} token</title></circle>)}
          </svg>
          <div className="account-usage-labels">{daily.filter((_, index) => index % 2 === 0 || index === 13).map((item) => <span key={item.key}>{item.label}</span>)}</div>
        </div>
        <div className="account-usage-breakdown">
          <div><span>Token masuk</span><strong>{inputTotal.toLocaleString("id-ID")}</strong></div>
          <div><span>Token keluar</span><strong>{outputTotal.toLocaleString("id-ID")}</strong></div>
          <div><span>Permintaan tercatat</span><strong>{requestTotal.toLocaleString("id-ID")}</strong></div>
        </div>
        {requestTotal === 0 && <p className="account-usage-empty">Belum ada pemakaian yang dilaporkan provider. Statistik akan terisi setelah percakapan AI berikutnya.</p>}
      </section>

      <section className="account-dashboard-grid" aria-label="Workspace shortcuts">
        <Link href="/ai" className="account-dash-card account-dash-featured">
          <span>01 / INTELLIGENCE</span><strong>Neftis AI</strong>
          <p>Kelola koneksi, model, dan percakapan AI.</p><i>↗</i>
        </Link>
        <Link href="/tools" className="account-dash-card">
          <span>02 / UTILITIES</span><strong>Pustaka alat</strong>
          <p>Gunakan alat digital untuk pekerjaan sehari-hari.</p><i>↗</i>
        </Link>
        <Link href="/profile" className="account-dash-card">
          <span>03 / IDENTITY</span><strong>Profil</strong>
          <p>Periksa identitas dan informasi akunmu.</p><i>↗</i>
        </Link>
        <Link href="/" className="account-dash-card">
          <span>04 / PREFERENCES</span><strong>Tampilan Neftis</strong>
          <p>Atur tema, wallpaper, dan bahasa dari ruang utama.</p><i>↗</i>
        </Link>
      </section>

      <footer className="account-dashboard-footer">
        <span>NEFTIS / PERSONAL SPACE</span><span>{session.user.email}</span>
        <details className="account-sensitive-actions">
          <summary>Pengaturan sensitif</summary>
          <form action={signOutAction}><button type="submit">Keluar dari akun</button></form>
        </details>
      </footer>
    </main>
  );
}
