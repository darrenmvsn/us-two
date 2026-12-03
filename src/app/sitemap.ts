import type { MetadataRoute } from 'next';
import { QUESTION_PAGES } from '@/lib/seo/question-pages';
import { absoluteUrl } from '@/lib/seo/site';
import { togetherPacks } from '@/lib/together/deck';

/** Every public page a search engine should know about. Built once per deploy; game pages (`/us`, `/join`, `/link`) are private and left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: absoluteUrl(path), changeFrequency: 'weekly', priority });
  return [
    page('/', 1),
    page('/questions', 0.9),
    ...QUESTION_PAGES.map((q) => page(`/questions/${q.slug}`, 0.8)),
    page('/together', 0.7),
    ...togetherPacks().map((pack) => page(`/together/${pack.id}`, 0.6)),
    { url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: 0.1 },
  ];
}
