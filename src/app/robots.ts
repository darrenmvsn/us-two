import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo/site';

/**
 * Crawl the public pages; stay out of a couple's game and the API. The pack
 * cover cards under `/api/together/` stay open: they are the pages' share
 * images, and link previews fetch them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/together/'], disallow: ['/us', '/join/', '/link/', '/api/'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
