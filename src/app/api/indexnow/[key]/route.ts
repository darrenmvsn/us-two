import { routeLimits } from '@/lib/http/limits';
import { clientKey } from '@/lib/http/rate-limit';
import { errorResponse, rateLimited } from '@/lib/http/responses';
import { indexNowKeyFile } from '@/lib/seo/indexnow';
import { guardRoute } from '@/lib/server/unexpected-error';

/**
 * The IndexNow key file. `next.config.ts` rewrites `/<key>.txt` here, the
 * address search engines check; it answers the key as plain text when the
 * name is `INDEXNOW_KEY`, else 404.
 */
export const GET = guardRoute(async function GET(request: Request, ctx: RouteContext<'/api/indexnow/[key]'>) {
  if (!routeLimits.read.allow(clientKey(request))) return rateLimited();
  const body = indexNowKeyFile((await ctx.params).key);
  if (body === null) return errorResponse(404, 'not_found');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
});
