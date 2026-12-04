// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A stand-in for posthog-js holding just the state `analytics.ts` reads: who it is, and what is registered. */
const fake = vi.hoisted(() => {
  const state = { distinctId: '', identified: false, props: {} as Record<string, unknown>, resets: 0 };
  const posthog = {
    init: vi.fn((_token: string, options: { bootstrap: { distinctID: string; isIdentifiedID: boolean } }) => {
      state.distinctId = options.bootstrap.distinctID;
      state.identified = options.bootstrap.isIdentifiedID;
    }),
    register: vi.fn((props: Record<string, unknown>) => Object.assign(state.props, props)),
    register_once: vi.fn((props: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(props)) if (!(key in state.props)) state.props[key] = value;
    }),
    get_property: vi.fn((key: string) => (key === '$user_state' ? (state.identified ? 'identified' : 'anonymous') : state.props[key])),
    get_distinct_id: vi.fn(() => state.distinctId),
    reset: vi.fn(() => {
      state.resets += 1;
      state.props = {};
      state.identified = false;
      state.distinctId = `0193c2d1-7b8a-7c3e-9f00-00000000000${state.resets}`;
    }),
    identify: vi.fn((id: string) => {
      state.distinctId = id;
      state.identified = true;
    }),
    setPersonProperties: vi.fn(),
    group: vi.fn(),
    capture: vi.fn(),
    captureException: vi.fn(),
  };
  return { state, posthog };
});
vi.mock('posthog-js', () => ({ posthog: fake.posthog }));

const ANON = '0193c2d1-7b8a-7c3e-9f00-1234567890ab';
const cookieValue = () => document.cookie.split('; ').find((part) => part.startsWith('us2_aid='))?.slice('us2_aid='.length);

/** A fresh copy of the module (it keeps the loaded client), started with `cookie` and posthog's `stored` properties already in the browser. */
async function started(cookie?: string, stored: Record<string, unknown> = {}) {
  fake.state.props = { ...stored };
  document.cookie = 'us2_aid=; Path=/; Max-Age=0';
  if (cookie) document.cookie = `us2_aid=${cookie}; Path=/`;
  vi.resetModules();
  const analytics = await import('./analytics');
  await analytics.startAnalytics();
  return analytics;
}

beforeEach(() => {
  fake.state.props = {};
  fake.state.resets = 0;
  for (const fn of Object.values(fake.posthog)) fn.mockClear();
});

describe('browser analytics', () => {
  it('marks a browser opened with ?internal=1 as ours, on this visit and later ones', async () => {
    window.history.replaceState(null, '', '/?internal=1');
    await started(`a.${ANON}`);
    expect(fake.state.props.internal).toBe(true);

    window.history.replaceState(null, '', '/');
    await started(`a.${ANON}`, { internal: true });
    expect(fake.state.props.internal).toBe(true);

    await started(`a.${ANON}`);
    expect(fake.state.props.internal).toBeUndefined();
  });

  it('starts with the browser\'s own id, and mints a fresh one for a cookie it cannot read', async () => {
    await started(`a.${ANON}`);
    expect(fake.posthog.init.mock.calls[0]![1]).toMatchObject({ bootstrap: { distinctID: ANON, isIdentifiedID: false } });

    fake.posthog.init.mockClear();
    await started('%E0%A4%A');
    const { distinctID } = fake.posthog.init.mock.calls[0]![1].bootstrap;
    expect(distinctID).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookieValue()).toBe(`a.${distinctID}`);
  });

  it('never lets a failing SDK call break the page', async () => {
    const { track, trackException } = await started(`a.${ANON}`);
    fake.posthog.capture.mockImplementationOnce(() => {
      throw new Error('storage full');
    });
    expect(() => track('start_cta_clicked', { placement: 'sticky_bar' })).not.toThrow();
    expect(() => trackException(new Error('x'))).not.toThrow();
  });

  it('identifies an anonymous browser as its player, with first touch, and remembers it in the cookie', async () => {
    const { identifyPlayer } = await started(`a.${ANON}`, { first_utm_source: 'tiktok' });
    identifyPlayer({ playerId: 'cmplayer0001', coupleId: 'cmcouple0001', seat: 0, hasPartner: false });
    expect(fake.posthog.reset).not.toHaveBeenCalled();
    expect(fake.posthog.identify).toHaveBeenCalledWith('cmplayer0001', { seat: 0, has_partner: false }, expect.objectContaining({ first_utm_source: 'tiktok' }));
    expect(fake.posthog.group).toHaveBeenCalledWith('couple', 'cmcouple0001');
    expect(cookieValue()).toBe('p.cmplayer0001');
  });

  it('updates the same player without identifying again', async () => {
    const { identifyPlayer } = await started('p.cmplayer0001');
    identifyPlayer({ playerId: 'cmplayer0001', coupleId: 'cmcouple0001', seat: 1, hasPartner: true });
    expect(fake.posthog.identify).not.toHaveBeenCalled();
    expect(fake.posthog.setPersonProperties).toHaveBeenCalledWith({ seat: 1, has_partner: true }, expect.objectContaining({ first_landing_path: '/' }));
  });

  it('starts afresh when a browser that was another player plays again, keeping its first touch and super properties', async () => {
    const { identifyPlayer } = await started('p.cmplayer0001', { first_referring_domain: 'www.google.com' });
    identifyPlayer({ playerId: 'cmplayer0009', coupleId: 'cmcouple0009', seat: 1, hasPartner: true });
    expect(fake.posthog.reset).toHaveBeenCalledTimes(1);
    expect(fake.state.props).toMatchObject({ app: 'us_two', env: 'development', schema_version: expect.any(Number), first_referring_domain: 'www.google.com', first_landing_path: '/' });
    expect(fake.posthog.identify).toHaveBeenCalledWith('cmplayer0009', { seat: 1, has_partner: true }, expect.objectContaining({ first_referring_domain: 'www.google.com' }));
    expect(cookieValue()).toBe('p.cmplayer0009');
  });

  it('forgets the player after the game ends, counting the browser anonymously again', async () => {
    const { forgetPlayer } = await started('p.cmplayer0001', { first_utm_source: 'tiktok' });
    forgetPlayer();
    // The mock's reset() empties every property, as posthog-js's persistence.clear() does.
    expect(fake.posthog.reset).toHaveBeenCalledTimes(1);
    expect(cookieValue()).toBe(`a.${fake.state.distinctId}`);
    expect(fake.state.props).toMatchObject({
      app: 'us_two',
      env: 'development',
      schema_version: expect.any(Number),
      first_utm_source: 'tiktok',
      first_landing_path: '/',
    });
  });
});
