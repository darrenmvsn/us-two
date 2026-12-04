/**
 * What the server and the browser share about analytics. No imports: the
 * browser bundle reads this file, so it must stay tiny.
 *
 * The project token is PostHog's public `phc_` key, shipped to every browser
 * by design (analytics standard rule 4). It is committed as the default so a
 * missing platform variable can never switch analytics off silently again;
 * `POSTHOG_PROJECT_TOKEN` overrides it, and `off` turns analytics off.
 */
export const ANALYTICS_APP = 'us_two';
/** 2: every event carries `env`, and a couple's events carry `couple_id` (2026-12-04). */
export const ANALYTICS_SCHEMA_VERSION = 2;

export const DEFAULT_POSTHOG_PROJECT_TOKEN = 'phc_ydC5keEyaZvgz3KFE7vRJervRC6nDPnDNq4KrgMAr6ZN';
export const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
export const POSTHOG_ASSETS_HOST = 'https://us-assets.i.posthog.com';
export const POSTHOG_UI_HOST = 'https://us.posthog.com';
/** The same-origin path the browser SDK sends to (`next.config.ts` rewrites it to PostHog), so the CSP stays `'self'`. */
export const POSTHOG_PROXY_PATH = '/ingest';

const OFF = 'off';

/** The token to send with: the variable when set, `null` when it says `off`, else the committed default. */
export function resolveProjectToken(value: string | undefined): string | null {
  const token = value?.trim() || DEFAULT_POSTHOG_PROJECT_TOKEN;
  return token.toLowerCase() === OFF ? null : token;
}

export const ANALYTICS_ENVS = ['production', 'preview', 'development'] as const;
export type AnalyticsEnv = (typeof ANALYTICS_ENVS)[number];

/**
 * Which deploy sent an event, from the platform (`VERCEL_ENV`), never guessed:
 * anything that is not a Vercel production or preview deploy is development.
 */
export function analyticsEnv(vercelEnv: string | undefined): AnalyticsEnv {
  return vercelEnv === 'production' || vercelEnv === 'preview' ? vercelEnv : 'development';
}

/**
 * The first-party cookie holding this browser's analytics id, shared by the
 * server's events and posthog-js (`bootstrap`). `a.<uuid>` before the browser
 * plays (anonymous), `p.<player id>` once it does. Not HttpOnly: the browser
 * writes it. It grants nothing; the player cookie is the credential.
 */
export const ANALYTICS_ID_COOKIE = 'us2_aid';
export const ANALYTICS_ID_MAX_AGE = 400 * 24 * 60 * 60;

export type AnalyticsId = { kind: 'anonymous'; id: string } | { kind: 'player'; id: string };

const ID = /^[A-Za-z0-9_-]{8,64}$/;

export function parseAnalyticsId(value: string | undefined | null): AnalyticsId | null {
  if (!value) return null;
  const [prefix, id, ...rest] = value.split('.');
  if (rest.length > 0 || !id || !ID.test(id)) return null;
  if (prefix === 'a') return { kind: 'anonymous', id };
  if (prefix === 'p') return { kind: 'player', id };
  return null;
}

export function formatAnalyticsId(value: AnalyticsId): string {
  return `${value.kind === 'anonymous' ? 'a' : 'p'}.${value.id}`;
}
