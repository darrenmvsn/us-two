import { cookies } from 'next/headers';
import { FIRST_TOUCH_COOKIE, FIRST_TOUCH_MAX_AGE, firstTouchCookieValue, parseFirstTouch, type FirstTouch } from '@/lib/analytics/first-touch';
import type { VisitSource } from '@/lib/analytics/visit-source';

/** The channel that first brought this browser, if one did in the last 30 days. */
export async function readFirstTouch(): Promise<FirstTouch | null> {
  return parseFirstTouch((await cookies()).get(FIRST_TOUCH_COOKIE)?.value);
}

/** Remember the first channel: a later visit never replaces it, except that a known channel replaces an unknown `other` site. */
export async function keepFirstTouch(source: VisitSource): Promise<void> {
  const jar = await cookies();
  const kept = parseFirstTouch(jar.get(FIRST_TOUCH_COOKIE)?.value);
  if (kept && !(kept.source === 'other' && source.source !== 'other')) return;
  jar.set(FIRST_TOUCH_COOKIE, firstTouchCookieValue(source), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: FIRST_TOUCH_MAX_AGE,
  });
}
