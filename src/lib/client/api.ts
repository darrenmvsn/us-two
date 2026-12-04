import { track } from './analytics';

/**
 * The browser's side of the API: JSON in, `{ ok, data }` or `{ ok: false,
 * message }` out, where the message is ready to show.
 */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; message: string };

const FALLBACK = 'Something went wrong. Check your connection and try again.';

/** A request's route with its ids replaced, so errors group by endpoint: `/api/us/this-or-that/:id/picks`. */
export function endpointOf(path: string): string {
  return path
    .split('?')[0]!
    .split('/')
    .map((part) => (/\d/.test(part) && part.length >= 8 ? ':id' : part))
    .join('/')
    .slice(0, 80);
}

/** Refusals already reported this page load, by endpoint and code: a poll that keeps failing is one error, not one every few seconds. */
const reportedRefusals = new Set<string>();

function reportRefused(path: string, init: { method: string }, status: number, code: string): void {
  const endpoint = `${init.method} ${endpointOf(path)}`;
  const short = code.slice(0, 40);
  const key = `${endpoint} ${short}`;
  if (reportedRefusals.has(key)) return;
  reportedRefusals.add(key);
  track('error_shown', { kind: 'api_error', status, code: short, endpoint });
}

export async function callApi<T = null>(path: string, init: { method: string; body?: unknown } = { method: 'GET' }): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method,
      headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
  } catch {
    reportRefused(path, init, 0, 'network');
    return { ok: false, status: 0, error: 'network', message: FALLBACK };
  }
  if (response.status === 204) return { ok: true, data: null as T };
  const json = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (response.ok) return { ok: true, data: json as T };
  const code = typeof json?.error === 'string' ? json.error : 'unknown';
  reportRefused(path, init, response.status, code);
  return {
    ok: false,
    status: response.status,
    error: code,
    message: typeof json?.message === 'string' ? json.message : FALLBACK,
  };
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
