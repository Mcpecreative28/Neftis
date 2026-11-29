import Link from "next/link";
import { count, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/auth/authorization";

export const dynamic = "force-dynamic";

type MetricValue = number | null;
type AuditEntry = { id: string; action: string; createdAt: Date };

async function safeRead<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try { return await read(); }
  catch (error) {
    console.error("[neftis-admin] Dashboard data unavailable", error);
    return fallback;
  }
}

export default async function AdminDashboardPage() {
  const admin = await getAdminContext();
  if (!admin) redirect("/admin/login");

  const dbPromise = import("@/lib/database").then(({ db }) => db).catch((error) => {
    console.error("[neftis-admin] Database connection unavailable", error);
    return null;
  });
  const schemaPromise = import("@/lib/database/schema").catch((error) => {
    console.error("[neftis-admin] Database schema unavailable", error);
    return null;
  });
  const [db, schema] = await Promise.all([dbPromise, schemaPromise]);

  const unavailable: MetricValue = null;
  const [accounts, usage, announcements, notifications, recent] = db && schema
    ? await Promise.all([
        safeRead(async () => (await db.select({ value: count() }).from(schema.authUser))[0]?.value ?? 0, unavailable),
        safeRead(async () => (await db.select({ value: count() }).from(schema.usageEvents))[0]?.value ?? 0, unavailable),
        safeRead(async () => (await db.select({ value: count() }).from(schema.announcements))[0]?.value ?? 0, unavailable),
        safeRead(async () => (await db.select({ value: count() }).from(schema.notifications))[0]?.value ?? 0, unavailable),
        safeRead(async () => db.select({
          id: schema.adminAuditLogs.id,
          action: schema.adminAuditLogs.action,
          createdAt: schema.adminAuditLogs.createdAt,
        }).from(schema.adminAuditLogs).orderBy(desc(schema.adminAuditLogs.createdAt)).limit(8), [] as AuditEntry[]),
      ])
    : [unavailable, unavailable, unavailable, unavailable, [] as AuditEntry[]];

  const metrics: Array<[string, MetricValue]> = [
    ["Akun terdaftar", accounts],
    ["Permintaan AI tercatat", usage],
    ["Pengumuman", announcements],
    ["Notifikasi", notifications],
  ];

  return (
    <main className="admin-console">
      <header className="admin-console-header">
        <Link href="/" className="admin-brand"><span>N</span> NEFTIS <small>CONTROL</small></Link>
        <div className="admin-identity"><span>{admin.role}</span><strong>{admin.user.name || admin.user.email}</strong></div>
      </header>
      <section className="admin-console-intro"><p className="admin-kicker">NEFTIS / OPERATIONS</p><h1>Ruang <em>pengelola.</em></h1><p>Ringkasan aktivitas dan pengaturan Neftis.</p></section>
      <section className="admin-metrics" aria-label="Ringkasan platform">
        {metrics.map(([label, value]) => <article className="admin-metric" key={label}><span>{label}</span><strong>{value === null ? "—" : value.toLocaleString("id-ID")}</strong></article>)}
      </section>
      <p className="admin-data-note">Statistik AI berasal dari permintaan yang berhasil dan dilaporkan oleh provider.</p>
      <section className="admin-console-grid">
        <article className="admin-panel admin-panel-feature"><p className="admin-kicker">PENERBITAN</p><h2>Pengumuman</h2><p>Tulis kabar produk, jadwal perawatan, dan perubahan fitur.</p><Link href="/admin/announcements">Buka pengelolaan ↗</Link></article>
        <article className="admin-panel"><p className="admin-kicker">ANGGOTA</p><h2>Pengguna</h2><p>Pengelolaan akun dan peran sedang disiapkan.</p><span className="admin-soon">Belum tersedia</span></article>
        <article className="admin-panel"><p className="admin-kicker">KEAMANAN</p><h2>Audit</h2><p>Catatan tindakan pengelola.</p><span className="admin-soon">Terhubung saat tabel siap</span></article>
      </section>
      <section className="admin-panel admin-audit"><div className="admin-panel-heading"><div><p className="admin-kicker">RIWAYAT</p><h2>Aktivitas terbaru</h2></div><span>{recent.length} catatan</span></div>
        {recent.length ? recent.map((entry) => <div className="admin-audit-row" key={entry.id}><span>{entry.action}</span><time dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toLocaleString("id-ID")}</time></div>) : <p className="admin-empty">Belum ada catatan yang bisa ditampilkan.</p>}
      </section>
    </main>
  );
}
