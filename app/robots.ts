import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'https://neftis.vercel.app').replace(/\/+$/, '');
  return {
    rules: [{
      userAgent: '*',
      allow: ['/', '/about', '/faq'],
      disallow: ['/api/', '/admin', '/ai', '/dashboard', '/profile', '/settings', '/projects', '/activity', '/artifacts', '/login', '/register', '/connectors', '/memory', '/studio', '/usage', '/skills', '/verify'],
    }],
    sitemap: base + '/sitemap.xml',
  };
}
