import type { PostHog } from 'posthog-js';
import type { BrowserEventName, BrowserEventProperties } from '@/lib/analytics/browser-events';
import {
  ANALYTICS_APP,
  ANALYTICS_ID_COOKIE,
  ANALYTICS_ID_MAX_AGE,
  ANALYTICS_SCHEMA_VERSION,
  POSTHOG_PROXY_PATH,
  POSTHOG_UI_HOST,
  analyticsEnv,
  formatAnalyticsId,
  parseAnalyticsId,
  resolveProjectToken,
  type AnalyticsId,
} from '@/lib/analytics/public-config';
import { firstTouchOf, type FirstTouchProperties } from '@/lib/analytics/browser-first-touch';

/**
 * The browser's analytics: posthog-js (Apache-2.0), loaded after the page so
 * a phone's first paint never waits on it, sent through our own `/ingest`
 * (`next.config.ts`) so the CSP stays `'self'`. Page views, page leaves with
 * scroll depth, autocapture, rage and dead clicks, exceptions, web vitals,
 * heatmaps and session replay (PostHog's own input masking) come from the SDK;
 * the journey steps only the browser sees are `track()`ed by name from
 * `browser-events.ts`.
 *
 * Identity: one id per browser, in the `us2_aid` cookie the server's events
 * read too. Anonymous until the browser plays, then the player id
 * (`identifyPlayer`), so a player is one person and their couple a group.
 */

let client: PostHog | null = null;
/** Calls made before posthog-js has loaded, replayed once it has. Bounded: with analytics off it never drains. */
const waiting: ((posthog: PostHog) => void)[] = [];
const MAX_WAITING = 50;

/** Analytics must never break a page: a call that throws is dropped. */
function run(call: (posthog: PostHog) => void, posthog: PostHog): void {
  try {
    call(posthog);
  } catch {
    // Nothing to tell the player; the SDK reports its own failures.
  }
}

function withPostHog(call: (posthog: PostHog) => void): void {
  if (client) {
    run(call, client);
    return;
  }
  if (waiting.length < MAX_WAITING) waiting.push(call);
}

/** A cookie's value, or undefined when it is missing or not valid percent-encoding (then a fresh id is minted). */
function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const found = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  if (!found) return undefined;
  try {
    return decodeURIComponent(found.slice(prefix.length));
  } catch {
    return undefined;
  }
}

function writeAnalyticsId(value: AnalyticsId): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${ANALYTICS_ID_COOKIE}=${formatAnalyticsId(value)}; Path=/; Max-Age=${ANALYTICS_ID_MAX_AGE}; SameSite=Lax${secure}`;
}

/** This browser's analytics id, minted (anonymous) on its first visit. */
function analyticsId(): AnalyticsId {
  const known = parseAnalyticsId(readCookie(ANALYTICS_ID_COOKIE));
  if (known) return known;
  const fresh: AnalyticsId = { kind: 'anonymous', id: crypto.randomUUID() };
  writeAnalyticsId(fresh);
  return fresh;
}

/** Load and start posthog-js. Called once, from `instrumentation-client.ts`. */
export async function startAnalytics(): Promise<void> {
  const token = resolveProjectToken(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);
  if (!token || client) return;
  const id = analyticsId();
  const { posthog } = await import('posthog-js');
  posthog.init(token, {
    api_host: POSTHOG_PROXY_PATH,
    ui_host: POSTHOG_UI_HOST,
    // History-change page views, and page leaves with scroll depth.
    defaults: '2025-05-24',
    person_profiles: 'identified_only',
    bootstrap: { distinctID: id.id, isIdentifiedID: id.kind === 'player' },
    autocapture: true,
    rageclick: true,
    capture_dead_clicks: true,
    capture_exceptions: true,
    capture_performance: { web_vitals: true },
    enable_heatmaps: true,
    disable_session_recording: false,
    // Nothing of PostHog's may draw on a player's screen.
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
  });
  // `?internal=1` marks this browser as ours (QA, agents), kept for its later visits and left out of the dashboards.
  internal = new URLSearchParams(window.location.search).get('internal') === '1' || posthog.get_property('internal') === true;
  registerSuperProperties(posthog);
  posthog.register_once(firstTouchOf(window.location, document.referrer));
  firstTouch = storedFirstTouch(posthog);
  client = posthog;
  for (const call of waiting.splice(0)) run(call, posthog);
}

/** This browser is ours (`?internal=1`, once): every event carries `internal: true`. */
let internal = false;

/** The first touch as registered at start (the stored one from an earlier visit wins), kept so a `reset()` cannot lose it. */
let firstTouch: Partial<FirstTouchProperties> = {};

function storedFirstTouch(posthog: PostHog): Partial<FirstTouchProperties> {
  const stored: Partial<FirstTouchProperties> = {};
  for (const key of FIRST_TOUCH_KEYS) {
    const value = posthog.get_property(key) as string | undefined;
    if (value) stored[key] = value;
  }
  return stored;
}

/** posthog-js's `reset()` clears every registered property: start afresh, then put back app, env, schema version and first touch. */
function resetKeepingBase(posthog: PostHog): void {
  posthog.reset();
  registerSuperProperties(posthog);
  posthog.register_once(firstTouch);
}

/** On every browser event: which app and deploy sent it (analytics standard rule 2). Cleared by `reset()`, so set again after it. */
function registerSuperProperties(posthog: PostHog): void {
  posthog.register({ app: ANALYTICS_APP, env: analyticsEnv(process.env.NEXT_PUBLIC_VERCEL_ENV), schema_version: ANALYTICS_SCHEMA_VERSION });
  if (internal) posthog.register({ internal: true });
}

/** Report one journey step only the browser sees. Never throws. */
export function track<E extends BrowserEventName>(event: E, properties: BrowserEventProperties<E>): void {
  withPostHog((posthog) => posthog.capture(event, properties));
}

/** A failed render, for error tracking: an error boundary catches it before the SDK's own handler can. */
export function trackException(error: unknown): void {
  withPostHog((posthog) => posthog.captureException(error));
}

/**
 * This browser plays as `playerId` in `coupleId`: one person per player, the
 * couple a group, first touch kept on the person. A browser that was another
 * player (a game ended on the other phone) starts afresh first.
 */
export function identifyPlayer(player: { playerId: string; coupleId: string; seat: 0 | 1; hasPartner: boolean }): void {
  withPostHog((posthog) => {
    if (posthog.get_distinct_id() !== player.playerId && posthog.get_property('$user_state') === 'identified') resetKeepingBase(posthog);
    if (posthog.get_distinct_id() !== player.playerId) posthog.identify(player.playerId, { seat: player.seat, has_partner: player.hasPartner }, firstTouch);
    else posthog.setPersonProperties({ seat: player.seat, has_partner: player.hasPartner }, firstTouch);
    posthog.group('couple', player.coupleId);
    writeAnalyticsId({ kind: 'player', id: player.playerId });
  });
}

/** This browser no longer plays (the game was ended): forget the player, keep counting the visitor. */
export function forgetPlayer(): void {
  withPostHog((posthog) => {
    resetKeepingBase(posthog);
    writeAnalyticsId({ kind: 'anonymous', id: posthog.get_distinct_id() });
  });
}

const FIRST_TOUCH_KEYS = [
  'first_utm_source',
  'first_utm_medium',
  'first_utm_campaign',
  'first_utm_content',
  'first_referrer',
  'first_referring_domain',
  'first_landing_path',
] as const satisfies readonly (keyof FirstTouchProperties)[];
