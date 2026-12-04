import { ANALYTICS_ID_COOKIE, parseAnalyticsId, type AnalyticsId } from '@/lib/analytics/public-config';
import { reportBrowserBecamePlayer } from '@/lib/analytics/product-events';

/** The browser's analytics id (written by `src/lib/client/analytics.ts`) from a request's cookies, or null. */
export function analyticsIdOf(request: Pick<Request, 'headers'>): AnalyticsId | null {
  const prefix = `${ANALYTICS_ID_COOKIE}=`;
  const raw = request.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
  if (!raw) return null;
  try {
    return parseAnalyticsId(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

/** After a phone starts, joins or is linked: merge its anonymous visits into the player it now plays as. */
export function linkBrowserToPlayer(request: Pick<Request, 'headers'>, playerId: string): void {
  const known = analyticsIdOf(request);
  if (known?.kind === 'anonymous') reportBrowserBecamePlayer(playerId, known.id, playerId);
}
