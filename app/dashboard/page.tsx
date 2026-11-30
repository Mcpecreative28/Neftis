import Link from "next/link";
import { redirect } from "next/navigation";
import { signOutAction } from "./actions";
import UsageAnalytics from "@/components/dashboard/usage-analytics";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/login?next=/dashboard");

  const firstName = session.user.name?.trim().split(/\\s+/)[0] || "Pengguna";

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

      <UsageAnalytics />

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
