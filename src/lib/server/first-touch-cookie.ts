import { cookies } from 'next/headers';
import { FIRST_TOUCH_COOKIE, FIRST_TOUCH_MAX_AGE, firstTouchCookieValue, parseFirstTouch, type FirstTouch } from '@/lib/analytics/first-touch';
import type { VisitSource } from '@/lib/analytics/visit-source';

/** The channel that first brought this browser, if one did in the last 30 days. */
export async function readFirstTouch(): Promise<FirstTouch | null> {
  return parseFirstTouch((await cookies()).get(FIRST_TOUCH_COOKIE)?.value);
}

/** Remember the first channel only: a later visit from elsewhere never replaces it. */
export async function keepFirstTouch(source: VisitSource): Promise<void> {
  const jar = await cookies();
  if (parseFirstTouch(jar.get(FIRST_TOUCH_COOKIE)?.value)) return;
  jar.set(FIRST_TOUCH_COOKIE, firstTouchCookieValue(source), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: FIRST_TOUCH_MAX_AGE,
  });
}
