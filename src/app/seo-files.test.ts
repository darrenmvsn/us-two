import { describe, expect, it } from 'vitest';
import { QUESTION_PAGES } from '@/lib/seo/question-pages';
import { DEFAULT_SITE_URL } from '@/lib/seo/site';
import { togetherPacks } from '@/lib/together/deck';
import robots from './robots';
import sitemap from './sitemap';

describe('sitemap', () => {
  const urls = sitemap().map((entry) => entry.url);

  it('lists every public page once, absolute, on the site', () => {
    expect(urls).toContain(`${DEFAULT_SITE_URL}/`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/questions`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/together`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/privacy`);
    for (const page of QUESTION_PAGES) expect(urls).toContain(`${DEFAULT_SITE_URL}/questions/${page.slug}`);
    for (const pack of togetherPacks()) expect(urls).toContain(`${DEFAULT_SITE_URL}/together/${pack.id}`);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('never lists a game page', () => {
    expect(urls.some((url) => /\/(us|join|link|api)(\/|$)/.test(new URL(url).pathname))).toBe(false);
  });
});

describe('robots', () => {
  it('keeps crawlers out of games and the API but lets them read share cards, and names the sitemap', () => {
    const { rules, sitemap: map } = robots();
    expect(rules).toEqual({ userAgent: '*', allow: ['/', '/api/together/'], disallow: ['/us', '/join/', '/link/', '/api/'] });
    expect(map).toBe(`${DEFAULT_SITE_URL}/sitemap.xml`);
  });
});
