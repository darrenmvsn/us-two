import { isbot } from 'isbot';
import { recordVisit, visitSchema } from '@/lib/analytics/visits';
import { visitorFromHeaders } from '@/lib/analytics/visitor-id';
import { firstIssue } from '@/lib/couple/inputs';
import { routeLimits } from '@/lib/http/limits';
import { clientKey } from '@/lib/http/rate-limit';
import { errorResponse, noContent, rateLimited, readJson } from '@/lib/http/responses';
import { siteUrl } from '@/lib/seo/site';
import { analyticsIdOf } from '@/lib/server/analytics-id-cookie';
import { keepFirstTouch } from '@/lib/server/first-touch-cookie';
import { guardRoute } from '@/lib/server/unexpected-error';

/**
 * A public page reports how its visitor arrived (`VisitBeacon`), so search,
 * AI assistants and posts can be credited (`visit_attributed`). Open to
 * anyone, no player needed; the first credited channel is kept in a cookie
 * for `couple_started`. Static pages stay static: the browser sends this,
 * not the page's render.
 */
export const POST = guardRoute(async function POST(request: Request) {
  // Crawlers are not visitors: no event, no first-touch cookie.
  if (isbot(request.headers.get('user-agent'))) return noContent();
  if (!routeLimits.visit.allow(clientKey(request))) return rateLimited();
  const json = await readJson(request);
  if (!json.ok) return json.response;
  const parsed = visitSchema.safeParse(json.body);
  if (!parsed.success) return errorResponse(400, 'invalid', firstIssue(parsed.error));

  const ownHosts = [new URL(request.url).hostname, new URL(siteUrl()).hostname];
  // The browser's analytics id when it has one, so the visit joins its journey (as the player once it plays); else a daily anonymous hash.
  const known = analyticsIdOf(request);
  const visitor = known?.kind === 'player' ? { player: known.id } : { visitor: known?.id ?? visitorFromHeaders(request.headers) };
  const result = recordVisit(parsed.data, { visitor, ownHosts });
  switch (result.kind) {
    case 'invalid':
      return errorResponse(400, 'invalid', result.message);
    case 'unattributed':
      return noContent();
    case 'attributed':
      await keepFirstTouch(result.source);
      return noContent();
  }
});
