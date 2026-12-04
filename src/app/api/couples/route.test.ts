import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAnalyticsTransportForTests, type AnalyticsEnvelope } from '@/lib/analytics';

const startCouple = vi.fn();
const setPlayerCookie = vi.fn();
vi.mock('@/lib/couple/game', () => ({ startCouple: (...args: unknown[]) => startCouple(...args) }));
vi.mock('@/lib/http/player-session', () => ({ setPlayerCookie: (...args: unknown[]) => setPlayerCookie(...args) }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
const readFirstTouch = vi.fn();
vi.mock('@/lib/server/first-touch-cookie', () => ({ readFirstTouch: () => readFirstTouch() }));

const { POST } = await import('./route');

const identified: AnalyticsEnvelope[] = [];
setAnalyticsTransportForTests(async (envelope) => {
  if (envelope.event === '$identify') identified.push(envelope);
});
afterAll(() => setAnalyticsTransportForTests(null));
const ANON_COOKIE = 'us2_aid=a.0193c2d1-7b8a-7c3e-9f00-1234567890ab';


let ip = 0;
function post(body: unknown, contentType = 'application/json', cookie?: string) {
  ip += 1;
  return new Request('http://test/api/couples', {
    method: 'POST',
    headers: { 'content-type': contentType, 'x-forwarded-for': `10.0.0.${ip}`, ...(cookie ? { cookie } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  startCouple.mockReset().mockResolvedValue({ token: 't', coupleId: 'c', playerId: 'cmplayer0001' });
  identified.length = 0;
  setPlayerCookie.mockReset();
  readFirstTouch.mockReset().mockResolvedValue(null);
});

describe('POST /api/couples', () => {
  it('refuses anything but JSON, before touching the database', async () => {
    expect((await POST(post('name=Alex', 'application/x-www-form-urlencoded'))).status).toBe(415);
    expect(startCouple).not.toHaveBeenCalled();
  });

  it('refuses a missing or overlong name with a message to show', async () => {
    const res = await POST(post({ name: '  ', timeZone: 'UTC' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid', message: 'Add your first name.' });
    expect((await POST(post({ name: 'x'.repeat(25), timeZone: 'UTC' }))).status).toBe(400);
    expect((await POST(post({ name: '<b>', timeZone: 'UTC' }))).status).toBe(400);
    expect(startCouple).not.toHaveBeenCalled();
  });

  it('starts a game, trims the name, falls back to UTC for an unknown zone and sets the cookie', async () => {
    const res = await POST(post({ name: ' Alex ', timeZone: 'Mars/Base' }));
    expect(res.status).toBe(201);
    expect(startCouple).toHaveBeenCalledWith({}, { name: 'Alex', timeZone: 'UTC', firstTouch: null });
    expect(setPlayerCookie).toHaveBeenCalledWith('t');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('passes on the channel that first brought this browser', async () => {
    readFirstTouch.mockResolvedValue({ source: 'google', medium: 'organic' });
    await POST(post({ name: 'Alex', timeZone: 'UTC' }));
    expect(startCouple).toHaveBeenCalledWith({}, { name: 'Alex', timeZone: 'UTC', firstTouch: { source: 'google', medium: 'organic' } });
  });

  it('merges the browser\'s anonymous visits into the new player', async () => {
    await POST(post({ name: 'Alex', timeZone: 'UTC' }, 'application/json', ANON_COOKIE));
    await new Promise((r) => setTimeout(r, 0));
    expect(identified).toHaveLength(1);
    expect(identified[0]).toMatchObject({ distinct_id: 'cmplayer0001', properties: { $anon_distinct_id: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' } });
  });

  it('rate limits one address', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 21; i += 1) {
      const req = new Request('http://test/api/couples', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.9.9.9' },
        body: JSON.stringify({ name: 'Alex', timeZone: 'UTC' }),
      });
      statuses.push((await POST(req)).status);
    }
    expect(statuses.at(-1)).toBe(429);
    expect(statuses.slice(0, 20).every((s) => s === 201)).toBe(true);
  });
});
