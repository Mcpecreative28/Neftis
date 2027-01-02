import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'https://neftis.vercel.app').replace(/\/+$/, '');
  return {
    rules: [{
      userAgent: '*',
      allow: ['/', '/about', '/faq', '/login', '/register'],
      // Auth screens stay crawlable so their noindex directive is visible;
      // private workspace routes and APIs are not advertised to crawlers.
      disallow: [
        '/api/', '/admin', '/ai', '/dashboard', '/profile', '/settings', '/projects',
        '/activity', '/artifacts', '/connectors', '/memory', '/studio', '/skills',
        '/plugins', '/models', '/providers', '/personality',
      ],
    }],
    sitemap: base + '/sitemap.xml',
  };
}
