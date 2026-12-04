import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAnalyticsTransportForTests, type AnalyticsEnvelope } from '@/lib/analytics';

const joinCouple = vi.fn();
const currentPlayer = vi.fn();
const setPlayerCookie = vi.fn();
vi.mock('@/lib/couple/game', () => ({ joinCouple: (...args: unknown[]) => joinCouple(...args) }));
vi.mock('@/lib/http/player-session', () => ({
  currentPlayer: () => currentPlayer(),
  setPlayerCookie: (...args: unknown[]) => setPlayerCookie(...args),
}));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

const { POST } = await import('./route');

const identified: AnalyticsEnvelope[] = [];
setAnalyticsTransportForTests(async (envelope) => {
  if (envelope.event === '$identify') identified.push(envelope);
});
afterAll(() => setAnalyticsTransportForTests(null));
const ANON_COOKIE = 'us2_aid=a.0193c2d1-7b8a-7c3e-9f00-1234567890ab';

let ip = 0;
function post(body: unknown, cookie?: string) {
  ip += 1;
  return new Request('http://test/api/couples/join', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.5.0.${ip}`, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}

const joining = { name: 'Sam', inviteCode: 'abcdefghjk' };

beforeEach(() => {
  joinCouple.mockReset().mockResolvedValue({ kind: 'joined', token: 't', playerId: 'cmplayer0002' });
  currentPlayer.mockReset().mockResolvedValue(null);
  setPlayerCookie.mockReset();
  identified.length = 0;
});

describe('POST /api/couples/join', () => {
  it('joins, sets the cookie and merges the browser\'s anonymous visits into the new player', async () => {
    const res = await POST(post(joining, ANON_COOKIE));
    expect(res.status).toBe(201);
    expect(setPlayerCookie).toHaveBeenCalledWith('t');
    await new Promise((r) => setTimeout(r, 0));
    expect(identified).toHaveLength(1);
    expect(identified[0]).toMatchObject({ distinct_id: 'cmplayer0002', properties: { $anon_distinct_id: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' } });
  });

  it('merges nothing when the join is refused', async () => {
    joinCouple.mockResolvedValue({ kind: 'taken' });
    expect((await POST(post(joining, ANON_COOKIE))).status).toBe(409);
    await new Promise((r) => setTimeout(r, 0));
    expect(identified).toHaveLength(0);
  });
});
