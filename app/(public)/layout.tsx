import type { ReactNode } from 'react';
import { PublicSiteShell } from '@/components/public/PublicSite';

export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <PublicSiteShell>{children}</PublicSiteShell>;
}
