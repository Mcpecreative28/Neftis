'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon } from '@/components/chat/icons';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import WorkspaceLoading from '@/components/workspace/WorkspaceLoading';
import AdminPanel from '@/components/admin/AdminPanel';
import '@/components/admin/admin.css';

export default function AdminPage() {
  const { data: session, isPending } = authClient.useSession();
  const [state, setState] = useState<'checking' | 'ok' | 'denied' | 'error'>('checking');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fadmin');
  }, [isPending, session]);

  useEffect(() => {
    if (isPending || !session?.user) return;
    let alive = true;
    void fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!alive) return;
        if (response.ok) {
          const data = (await response.json().catch(() => ({}))) as { email?: string };
          setEmail(data.email || session.user.email || '');
          setState('ok');
        } else if (response.status === 401 || response.status === 403) {
          setState('denied');
        } else {
          setState('error');
        }
      })
      .catch(() => { if (alive) setState('error'); });
    return () => { alive = false; };
  }, [isPending, session]);

  if (isPending || !session?.user || state === 'checking') {
    return <WorkspaceLoading />;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Admin';
  const user = { name, email: session.user.email };

  if (state === 'denied' || state === 'error') {
    const id = /^id/i.test((typeof navigator !== 'undefined' && navigator.language) || '');
    return (
      <WorkspaceShell active='/admin' user={user} hideHeader>
        <div className='ad-content'>
          <WorkspacePageHeader
            eyebrow='ADMIN'
            title={id ? 'Akses ditolak' : 'Access denied'}
            description={id ? 'Akun ini tidak terdaftar sebagai admin Neftis.' : 'This account is not listed as a Neftis admin.'}
          />
          <div className='ad-card ad-empty'>
            <div style={{ display: 'grid', justifyItems: 'center', gap: '10px', maxWidth: '46ch' }}>
              <Icon name='lock' />
              <p style={{ margin: 0 }}>{state === 'error' ? (id ? 'Status admin gagal diperiksa. Coba muat ulang halaman.' : 'Could not check admin status. Reload the page.') : (id ? 'Minta pemilik situs menambahkan email akunmu ke NEFTIS_SUPERADMIN_EMAILS atau NEFTIS_ADMIN_EMAILS.' : 'Ask the site owner to add your account email to NEFTIS_SUPERADMIN_EMAILS or NEFTIS_ADMIN_EMAILS.')}</p>
              <Link href='/ai' className='ad-ghost-btn' style={{ minHeight: '36px' }}>{id ? 'Kembali ke AI workspace' : 'Back to AI workspace'}</Link>
            </div>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell active='/admin' user={user} hideHeader>
      <AdminPanel email={email} />
    </WorkspaceShell>
  );
}
