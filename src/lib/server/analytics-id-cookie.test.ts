import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setAnalyticsTransportForTests, type AnalyticsEnvelope } from '@/lib/analytics';
import { analyticsIdOf, linkBrowserToPlayer } from './analytics-id-cookie';

const withCookie = (cookie?: string) => ({ headers: new Headers(cookie ? { cookie } : {}) });

describe('analyticsIdOf', () => {
  it('reads the browser analytics id among other cookies', () => {
    expect(analyticsIdOf(withCookie('us2_from=google.organic; us2_aid=a.0193c2d1-7b8a-7c3e-9f00-1234567890ab; other=1'))).toEqual({
      kind: 'anonymous',
      id: '0193c2d1-7b8a-7c3e-9f00-1234567890ab',
    });
    expect(analyticsIdOf(withCookie('us2_aid=p.cmabc123def456'))).toEqual({ kind: 'player', id: 'cmabc123def456' });
  });

  it('is null without the cookie or with one it did not write', () => {
    expect(analyticsIdOf(withCookie())).toBeNull();
    expect(analyticsIdOf(withCookie('us2_aid=%E0%A4%A'))).toBeNull();
    expect(analyticsIdOf(withCookie('us2_aid=hello'))).toBeNull();
  });
});

describe('linkBrowserToPlayer', () => {
  const sent: AnalyticsEnvelope[] = [];
  beforeEach(() => {
    sent.length = 0;
    setAnalyticsTransportForTests(async (envelope) => {
      sent.push(envelope);
    });
  });
  afterEach(() => setAnalyticsTransportForTests(null));
  const settle = () => new Promise((r) => setTimeout(r, 0));

  it('merges an anonymous browser into the player it became with $identify', async () => {
    linkBrowserToPlayer(withCookie('us2_aid=a.0193c2d1-7b8a-7c3e-9f00-1234567890ab'), 'cmplayer0001');
    await settle();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ event: '$identify', distinct_id: 'cmplayer0001', properties: { $anon_distinct_id: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' } });
  });

  it('sends nothing for a browser that already plays or has no analytics id', async () => {
    linkBrowserToPlayer(withCookie('us2_aid=p.cmplayer0002'), 'cmplayer0001');
    linkBrowserToPlayer(withCookie(), 'cmplayer0001');
    await settle();
    expect(sent).toHaveLength(0);
  });
});
