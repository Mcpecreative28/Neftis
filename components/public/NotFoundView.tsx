'use client';

import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { BrandMark } from './BrandMark';

export default function NotFoundView() {
  const { locale } = useLocale();
  const id = locale === 'id';
  return (
    <main id="main" tabIndex={-1} className="nf-404">
      <div className="nf-404-card">
        <span className="nf-404-mark" aria-hidden="true"><BrandMark /></span>
        <p className="nf-404-code">404</p>
        <h1>{id ? 'Halaman tidak ditemukan' : 'Page not found'}</h1>
        <p>{id
          ? 'Alamat ini tidak ada atau sudah dipindahkan. Kembali ke beranda atau langsung buka ruang kerja AI.'
          : 'This address does not exist or has moved. Head back home or open the AI workspace directly.'}</p>
        <div className="nf-404-actions">
          <Link href="/" className="is-primary">{id ? 'Kembali ke beranda' : 'Back to home'}</Link>
          <Link href="/ai">{id ? 'Buka ruang kerja' : 'Open workspace'}</Link>
        </div>
      </div>
    </main>
  );
}
