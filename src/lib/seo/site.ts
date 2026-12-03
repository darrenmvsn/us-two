import type { Metadata } from 'next';

/** Where the live site is, for absolute links in the sitemap, canonical tags and share images. */
export const DEFAULT_SITE_URL = 'https://us-two-silk.vercel.app';

type Env = Record<string, string | undefined>;

/** `NEXT_PUBLIC_SITE_URL` when it is an http(s) origin, else the default. Always without a trailing slash. */
export function siteUrl(env: Env = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
    } catch {
      // An unreadable value falls back to the default rather than breaking every page.
    }
  }
  return DEFAULT_SITE_URL;
}

export function absoluteUrl(path: string, env: Env = process.env): string {
  return `${siteUrl(env)}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * The search consoles' ownership tokens, so proving the site is a pasted
 * value: `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`. Unset
 * renders no tag.
 */
export function siteVerification(env: Env = process.env): Metadata['verification'] {
  const google = env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = env.BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { 'msvalidate.01': bing } } : {}),
  };
}
