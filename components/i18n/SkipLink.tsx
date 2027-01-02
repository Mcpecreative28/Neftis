'use client';

import { useLocale } from '@/components/i18n/LocaleProvider';

export default function SkipLink() {
  const { locale } = useLocale();
  return <a className="nf-skip-link" href="#main">{locale === 'id' ? 'Lompat ke konten utama' : 'Skip to main content'}</a>;
}
