import { runAfterResponse } from '@/lib/after-response';
import { readAnalyticsConfig, type AnalyticsConfig } from './analytics-config';
import {
  AnalyticsVocabularyError,
  validateEventProperties,
  type AnalyticsEventName,
  type AnalyticsEventProperties,
} from './event-catalog';
import { analyticsEventUuid } from './event-id';
import { createPostHogTransport, type AnalyticsEnvelope, type AnalyticsTransport } from './posthog-transport';
import { ANALYTICS_APP, ANALYTICS_SCHEMA_VERSION, analyticsEnv } from './public-config';

/**
 * Server-side product analytics, sent to the PostHog project Viralab,
 * DesignLoop and Moatlab share. Ported from Moatlab's `src/lib/analytics/capture.ts`:
 *
 * - Every event here is a fact the server owns (a couple started, a round
 *   revealed). What only the browser sees (a link shared, a page viewed) is
 *   posthog-js's (`src/lib/client/analytics.ts`).
 * - Identity is the player id, the same id the browser identifies as, so a
 *   player is one PostHog person; a visitor not yet playing is the browser's
 *   anonymous analytics id. An event carries only what `event-catalog.ts`
 *   allows: no IP, no typed text.
 * - `captureProductEvent` never throws in production and never delays the
 *   response: delivery is scheduled with Next's `after()` or, outside a
 *   request scope, as a promise nobody awaits. A failed send is logged.
 * - `POSTHOG_PROJECT_TOKEN=off`: off, with one warning per process.
 * - Under tests nothing is sent unless a test installs a transport
 *   (`setAnalyticsTransportForTests`), and a vocabulary violation throws so
 *   the test fails; in production it is dropped with an error log.
 */

/**
 * Who the fact is about. A player is a PostHog person (the browser
 * identifies as the same id) and their couple, when the fact knows it, a
 * `couple` group; a visitor not yet playing stays personless until the
 * browser identifies, as posthog-js's `identified_only` does.
 */
export type AnalyticsActor = { player: string; couple?: string } | { visitor: string };

export interface ProductEvent<E extends AnalyticsEventName> {
  event: E;
  actor: AnalyticsActor;
  /**
   * The id of the fact this event reports: the
   * event's `uuid` is derived from it, so reporting the
   * same fact twice sends the same uuid. That lets PostHog merge the copies
   * later; it does not promise one stored event, so analyses that must be
   * exact count distinct uuids.
   */
  factId: string;
  properties: AnalyticsEventProperties<E>;
}

const DISTINCT_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** On every server event: which app and deploy sent it, and GeoIP off because every request comes from our server. */
export function commonProperties(env: Record<string, string | undefined> = process.env) {
  return {
    app: ANALYTICS_APP,
    env: analyticsEnv(env.VERCEL_ENV || env.NEXT_PUBLIC_VERCEL_ENV),
    schema_version: ANALYTICS_SCHEMA_VERSION,
    $geoip_disable: true,
  } as const;
}

function actorProperties(actor: AnalyticsActor): Record<string, unknown> {
  if ('visitor' in actor) return { $process_person_profile: false };
  return actor.couple ? { couple_id: actor.couple, $groups: { couple: actor.couple } } : {};
}

function distinctIdOf(actor: AnalyticsActor): string {
  return 'visitor' in actor ? actor.visitor : actor.player;
}

function isTestRun(): boolean {
  return process.env.VITEST === 'true' || process.env.NODE_ENV === 'test';
}

/**
 * The envelope for one event: validated properties plus the common ones, a
 * deterministic `uuid` and a timestamp. Pure; throws `AnalyticsVocabularyError`.
 */
export function buildAnalyticsEnvelope<E extends AnalyticsEventName>(
  input: ProductEvent<E>,
  now: Date = new Date(),
): AnalyticsEnvelope {
  const properties = validateEventProperties(input.event, input.properties);
  const distinctId = distinctIdOf(input.actor);
  if (!DISTINCT_ID.test(distinctId) || ('couple' in input.actor && input.actor.couple !== undefined && !DISTINCT_ID.test(input.actor.couple))) {
    throw new AnalyticsVocabularyError(`"${input.event}" refused: ids must be a player, couple or analytics id`);
  }
  if (!input.factId) {
    throw new AnalyticsVocabularyError(`"${input.event}" refused: it needs the id of the fact it reports`);
  }
  return {
    event: input.event,
    distinct_id: distinctId,
    uuid: analyticsEventUuid(input.event, input.factId),
    timestamp: now.toISOString(),
    properties: { ...properties, ...actorProperties(input.actor), ...commonProperties() },
  };
}

/**
 * PostHog's `$identify`: the browser that was `anonymousId` is now `playerId`,
 * so its visits before playing join the player's journey. Sent by the server
 * the moment a phone starts, joins or is linked, so the merge never waits on
 * the browser's next page. `factId` names the row that made the player.
 */
export function buildIdentityEnvelope(playerId: string, anonymousId: string, factId: string, now: Date = new Date()): AnalyticsEnvelope {
  if (!DISTINCT_ID.test(playerId) || !DISTINCT_ID.test(anonymousId) || !factId) {
    throw new AnalyticsVocabularyError('"$identify" refused: ids must be a player and an analytics id');
  }
  return {
    event: '$identify',
    distinct_id: playerId,
    uuid: analyticsEventUuid('$identify', `${factId}:${anonymousId}`),
    timestamp: now.toISOString(),
    properties: { $anon_distinct_id: anonymousId, ...commonProperties() },
  };
}

let testTransport: AnalyticsTransport | null = null;
let productionTransport: { config: AnalyticsConfig; transport: AnalyticsTransport } | null = null;
let warnedOff = false;
let warnedInvalid = false;

/** Install a transport in place of PostHog (tests only). Returns the previous one; pass `null` to remove it. */
export function setAnalyticsTransportForTests(transport: AnalyticsTransport | null): AnalyticsTransport | null {
  const previous = testTransport;
  testTransport = transport;
  return previous;
}

function resolveTransport(): AnalyticsTransport | null {
  if (testTransport) return testTransport;
  if (isTestRun()) return null;

  const result = readAnalyticsConfig(process.env);
  switch (result.kind) {
    case 'not_configured':
      if (!warnedOff) {
        warnedOff = true;
        console.warn('[analytics] product analytics is off: POSTHOG_PROJECT_TOKEN is off, so no event is sent.');
      }
      return null;
    case 'invalid':
      if (!warnedInvalid) {
        warnedInvalid = true;
        console.error(`[analytics] product analytics is off: ${result.variable} ${result.reason}.`);
      }
      return null;
    case 'configured': {
      const { config } = result;
      const same =
        productionTransport?.config.projectToken === config.projectToken &&
        productionTransport.config.host === config.host;
      if (!productionTransport || !same) {
        productionTransport = { config, transport: createPostHogTransport(config) };
      }
      return productionTransport.transport;
    }
  }
}

async function deliver(transport: AnalyticsTransport, envelope: AnalyticsEnvelope): Promise<void> {
  try {
    await transport(envelope);
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown error';
    console.error(`[analytics] event "${envelope.event}" not sent: ${reason}`);
  }
}

/** Report one fact. Returns at once; never throws outside tests. */
export function captureProductEvent<E extends AnalyticsEventName>(input: ProductEvent<E>): void {
  send(() => buildAnalyticsEnvelope(input));
}

/** Merge a browser's anonymous journey into the player it became. Returns at once; never throws outside tests. */
export function captureIdentity(playerId: string, anonymousId: string, factId: string): void {
  send(() => buildIdentityEnvelope(playerId, anonymousId, factId));
}

function send(build: () => AnalyticsEnvelope): void {
  try {
    const envelope = build();
    const transport = resolveTransport();
    if (!transport) return;
    runAfterResponse(() => deliver(transport, envelope));
  } catch (error) {
    if (isTestRun()) throw error;
    const reason = error instanceof Error ? error.message : 'unknown error';
    console.error(`[analytics] event dropped: ${reason}`);
  }
}
