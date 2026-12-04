import { afterEach, describe, expect, it } from 'vitest';
import { buildAnalyticsEnvelope, buildIdentityEnvelope, commonProperties } from './capture';
import { AnalyticsVocabularyError } from './event-catalog';
import { ANALYTICS_SCHEMA_VERSION } from './public-config';

const NOW = new Date('2026-12-04T00:00:00.000Z');
const vercelEnv = process.env.VERCEL_ENV;
afterEach(() => {
  if (vercelEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = vercelEnv;
});

describe('server events', () => {
  it('sends a player fact as that player, in their couple group, with app, env and schema version', () => {
    process.env.VERCEL_ENV = 'production';
    const envelope = buildAnalyticsEnvelope(
      { event: 'round_revealed', actor: { player: 'player_1', couple: 'couple_1' }, factId: 'round_1', properties: { kind: 'pick', round_number: 1, matched: true } },
      NOW,
    );
    expect(envelope).toMatchObject({ event: 'round_revealed', distinct_id: 'player_1', timestamp: NOW.toISOString() });
    expect(envelope.properties).toEqual({
      kind: 'pick',
      round_number: 1,
      matched: true,
      couple_id: 'couple_1',
      $groups: { couple: 'couple_1' },
      app: 'us_two',
      env: 'production',
      schema_version: ANALYTICS_SCHEMA_VERSION,
      $geoip_disable: true,
    });
  });

  it('keeps a visitor not yet playing personless, as posthog-js does before identify', () => {
    const envelope = buildAnalyticsEnvelope(
      { event: 'visit_attributed', actor: { visitor: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' }, factId: 'f', properties: { landing: 'home', via: 'referrer', utm_source: 'google' } },
      NOW,
    );
    expect(envelope.distinct_id).toBe('0193c2d1-7b8a-7c3e-9f00-1234567890ab');
    expect(envelope.properties).toMatchObject({ $process_person_profile: false });
    expect(envelope.properties).not.toHaveProperty('couple_id');
  });

  it('sends a visit from a browser that already plays as that player, person-processed, with no couple it does not know', () => {
    const envelope = buildAnalyticsEnvelope(
      { event: 'visit_attributed', actor: { player: 'cmabc123def456' }, factId: 'f', properties: { landing: 'home', via: 'referrer', utm_source: 'google' } },
      NOW,
    );
    expect(envelope.distinct_id).toBe('cmabc123def456');
    expect(envelope.properties).not.toHaveProperty('$process_person_profile');
    expect(envelope.properties).not.toHaveProperty('couple_id');
    expect(envelope.properties).not.toHaveProperty('$groups');
  });

  it('names anything but a Vercel production or preview deploy "development"', () => {
    expect(commonProperties({ VERCEL_ENV: 'preview' }).env).toBe('preview');
    expect(commonProperties({ NEXT_PUBLIC_VERCEL_ENV: 'production' }).env).toBe('production');
    expect(commonProperties({}).env).toBe('development');
  });

  it('refuses an id that could carry text', () => {
    expect(() =>
      buildAnalyticsEnvelope({ event: 'pack_chosen', actor: { player: 'p 1', couple: 'c' }, factId: 'f', properties: { pack: 'deep' } }),
    ).toThrow(AnalyticsVocabularyError);
  });

  it('merges a browser into its player with $identify, the same uuid each time', () => {
    const first = buildIdentityEnvelope('player_1', 'anon-123', 'player_1', NOW);
    expect(first).toMatchObject({ event: '$identify', distinct_id: 'player_1', properties: { $anon_distinct_id: 'anon-123', app: 'us_two' } });
    expect(buildIdentityEnvelope('player_1', 'anon-123', 'player_1').uuid).toBe(first.uuid);
    expect(() => buildIdentityEnvelope('player_1', 'not an id', 'player_1')).toThrow(AnalyticsVocabularyError);
  });
});
