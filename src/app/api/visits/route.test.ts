import { beforeEach, describe, expect, it, vi } from 'vitest';

const recordVisit = vi.fn();
const keepFirstTouch = vi.fn();
vi.mock('@/lib/analytics/visits', async (original) => ({
  ...(await original<typeof import('@/lib/analytics/visits')>()),
  recordVisit: (...args: unknown[]) => recordVisit(...args),
}));
vi.mock('@/lib/server/first-touch-cookie', () => ({ keepFirstTouch: (...args: unknown[]) => keepFirstTouch(...args) }));

const { POST } = await import('./route');

let ip = 0;
function post(body: unknown, headers: Record<string, string> = {}) {
  ip += 1;
  return new Request('http://test.local/api/visits', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.0.${ip}`, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const visit = { landing: 'home', search: '', referrer: 'https://www.google.com/' };

beforeEach(() => {
  recordVisit.mockReset();
  keepFirstTouch.mockReset();
});

describe('POST /api/visits', () => {
  it('refuses another site and a bad body before recording anything', async () => {
    expect((await POST(post(visit, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
    expect((await POST(post('landing=home', { 'content-type': 'text/plain' }))).status).toBe(415);
    expect((await POST(post({ ...visit, landing: 'us' }))).status).toBe(400);
    expect((await POST(post({ ...visit, extra: 1 }))).status).toBe(400);
    expect(recordVisit).not.toHaveBeenCalled();
  });

  it('keeps the first channel when the visit is credited', async () => {
    const source = { via: 'referrer', source: 'google', medium: 'organic', campaign: null, content: null };
    recordVisit.mockReturnValue({ kind: 'attributed', source });
    const res = await POST(post(visit));
    expect(res.status).toBe(204);
    expect(recordVisit.mock.calls[0]![1]).toMatchObject({ ownHosts: ['test.local', 'us-two-silk.vercel.app'] });
    expect(recordVisit.mock.calls[0]![1].visitor.visitor).toMatch(/^v_[0-9a-f]{32}$/);
    expect(keepFirstTouch).toHaveBeenCalledWith(source);
  });

  it('answers 204 and keeps nothing when there is nothing to credit, 400 for an unknown page', async () => {
    recordVisit.mockReturnValue({ kind: 'unattributed' });
    expect((await POST(post(visit))).status).toBe(204);
    expect(keepFirstTouch).not.toHaveBeenCalled();
    recordVisit.mockReturnValue({ kind: 'invalid', message: 'No such page.' });
    expect((await POST(post(visit))).status).toBe(400);
  });

  it('rate limits one address', async () => {
    recordVisit.mockReturnValue({ kind: 'unattributed' });
    const statuses: number[] = [];
    for (let i = 0; i < 31; i += 1) statuses.push((await POST(post(visit, { 'x-forwarded-for': '10.9.9.9' }))).status);
    expect(statuses.at(-1)).toBe(429);
    expect(statuses.slice(0, 30).every((s) => s === 204)).toBe(true);
  });

  it('credits the visit to the browser analytics id when it has one', async () => {
    recordVisit.mockReturnValue({ kind: 'unattributed' });
    await POST(post(visit, { cookie: 'us2_aid=a.0193c2d1-7b8a-7c3e-9f00-1234567890ab' }));
    expect(recordVisit.mock.calls[0]![1].visitor).toEqual({ visitor: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' });
  });

  it('credits a browser that already plays to its player, so the visit lands on their person', async () => {
    recordVisit.mockReturnValue({ kind: 'unattributed' });
    await POST(post(visit, { cookie: 'us2_aid=p.cmabc123def456' }));
    expect(recordVisit.mock.calls[0]![1].visitor).toEqual({ player: 'cmabc123def456' });
  });

  it('records nothing for a crawler', async () => {
    expect((await POST(post(visit, { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }))).status).toBe(204);
    expect(recordVisit).not.toHaveBeenCalled();
  });
});
