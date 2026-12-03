import { VISIT_TAG_SLUG, type VisitSource } from './visit-source';

/**
 * The channel that first brought this browser, kept in a first-party cookie
 * for 30 days so a game started later can say where its starter came from.
 * The cookie holds only the source and medium slugs ("google.organic"),
 * never an address, a name or an id. Pure; the cookie itself is set by
 * `POST /api/visits` and read by `POST /api/couples`.
 */
export const FIRST_TOUCH_COOKIE = 'us2_from';
export const FIRST_TOUCH_MAX_AGE = 30 * 24 * 60 * 60;

export interface FirstTouch {
  source: string;
  medium: string | null;
}

export function firstTouchCookieValue(visit: Pick<VisitSource, 'source' | 'medium'>): string {
  return visit.medium ? `${visit.source}.${visit.medium}` : visit.source;
}

/** The cookie's channel, or null when it is absent or not one this app wrote. */
export function parseFirstTouch(value: string | undefined): FirstTouch | null {
  if (!value) return null;
  const parts = value.split('.');
  if (parts.length > 2 || !parts.every((part) => VISIT_TAG_SLUG.test(part))) return null;
  return { source: parts[0]!, medium: parts[1] ?? null };
}
