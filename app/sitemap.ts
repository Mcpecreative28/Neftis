import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'https://neftis.vercel.app').replace(/\/+$/, '');
  const lastModified = new Date();
  return [
    { url: base + '/', lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: base + '/about', lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: base + '/faq', lastModified, changeFrequency: 'monthly', priority: 0.6 },
  ];
}
