/**
 * Where a visit came from, in the slugs `visit_attributed` carries: the
 * `utm_*` tags of a tagged link when it has a source, else the site the
 * visitor followed a link from (`Referer`), named by a fixed list. Pure.
 *
 * Tags are short slugs (the shared convention with Viralab and Moatlab):
 * lower-cased, trimmed, and dropped when they are anything else, so a pasted
 * email or URL never reaches analytics.
 */

export type VisitMedium = 'organic' | 'social' | 'referral';

export interface VisitSource {
  /** `tag`: a tagged link; `referrer`: the site linked here. */
  via: 'tag' | 'referrer';
  source: string;
  medium: string | null;
  campaign: string | null;
  content: string | null;
}

export const VISIT_TAG_SLUG = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function slug(params: URLSearchParams, name: string): string | null {
  const values = params.getAll(name);
  // A repeated parameter is ambiguous, so it counts as absent.
  if (values.length !== 1) return null;
  const value = values[0]!.trim().toLowerCase();
  return VISIT_TAG_SLUG.test(value) ? value : null;
}

/** The tags of a landing page's query string (`?utm_source=…`); a visit counts as tagged only with a source. */
export function visitTagsFrom(search: string): VisitSource | null {
  const params = new URLSearchParams(search);
  const source = slug(params, 'utm_source');
  if (!source) return null;
  return { via: 'tag', source, medium: slug(params, 'utm_medium'), campaign: slug(params, 'utm_campaign'), content: slug(params, 'utm_content') };
}

/** Known referrers: a host pattern, the slug it is counted as, and how people reach us from it. */
const REFERRERS: readonly { host: RegExp; source: string; medium: VisitMedium }[] = [
  // Search engines, by any country domain (Google's search only, not Gmail or Docs), and Google's Android search app.
  { host: /^(www\.)?google(\.[a-z]{2,3}){1,2}$|^com\.google\.android\.googlequicksearchbox$/, source: 'google', medium: 'organic' },
  { host: /(^|\.)bing\.com$/, source: 'bing', medium: 'organic' },
  { host: /(^|\.)duckduckgo\.com$/, source: 'duckduckgo', medium: 'organic' },
  { host: /(^|\.)yahoo(\.[a-z]{2,3}){1,2}$/, source: 'yahoo', medium: 'organic' },
  { host: /(^|\.)ecosia\.org$/, source: 'ecosia', medium: 'organic' },
  // AI assistants answer from search indexes, so a link from one is organic too.
  { host: /(^|\.)chatgpt\.com$|^chat\.openai\.com$/, source: 'chatgpt', medium: 'organic' },
  { host: /(^|\.)perplexity\.ai$/, source: 'perplexity', medium: 'organic' },
  // Social apps, with their link shorteners and in-app link hosts (l.instagram.com, lm.facebook.com).
  { host: /(^|\.)tiktok\.com$/, source: 'tiktok', medium: 'social' },
  { host: /(^|\.)instagram\.com$/, source: 'instagram', medium: 'social' },
  { host: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/, source: 'facebook', medium: 'social' },
  { host: /(^|\.)pinterest(\.[a-z]{2,3}){1,2}$|^pin\.it$/, source: 'pinterest', medium: 'social' },
  { host: /(^|\.)reddit\.com$|^redd\.it$/, source: 'reddit', medium: 'social' },
  { host: /(^|\.)(x\.com|twitter\.com)$|^t\.co$/, source: 'x', medium: 'social' },
  { host: /(^|\.)youtube\.com$|^youtu\.be$/, source: 'youtube', medium: 'social' },
];

/** The host a referrer names (an Android app's package for `android-app://`), lower-cased; null when it names none. */
function referrerHost(referrer: string): string | null {
  try {
    const url = new URL(referrer);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'android-app:') return url.hostname.toLowerCase() || null;
    return null;
  } catch {
    return null;
  }
}

/**
 * The site a visitor followed a link from, or null when there is none to
 * credit: no referrer, an unreadable one, or one of our own pages
 * (`ownHosts`, matched exactly).
 */
export function classifyReferrer(referrer: string | null, ownHosts: readonly string[]): VisitSource | null {
  if (!referrer) return null;
  const host = referrerHost(referrer);
  if (!host || ownHosts.some((own) => own.toLowerCase() === host)) return null;
  const known = REFERRERS.find((r) => r.host.test(host));
  return {
    via: 'referrer',
    source: known?.source ?? 'other',
    medium: known?.medium ?? 'referral',
    campaign: null,
    content: null,
  };
}

/** A tagged link wins over the referrer: the tag says which post it was. */
export function visitSource(input: { search: string; referrer: string | null; ownHosts: readonly string[] }): VisitSource | null {
  return visitTagsFrom(input.search) ?? classifyReferrer(input.referrer, input.ownHosts);
}
