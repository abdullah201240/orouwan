import { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: [
        '*',
        'GPTBot',
        'ChatGPT-User',
        'ClaudeBot',
        'Claude-Web',
        'Google-Extended',
        'PerplexityBot',
        'Applebot-Extended'
      ],
      allow: '/',
      disallow: [
        '/api/',
        '/admin/',
        '/login',
        '/register',
        '/profile',
        '/orders/',
        '/checkout',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
