import { afterEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('./analytics', () => ({ track: (...args: unknown[]) => track(...args) }));

const { callApi, endpointOf } = await import('./api');

afterEach(() => vi.unstubAllGlobals());

describe('endpointOf', () => {
  it('replaces ids so refused requests group by route', () => {
    expect(endpointOf('/api/us/this-or-that/cmabc123def456ghi/picks')).toBe('/api/us/this-or-that/:id/picks');
    expect(endpointOf('/api/us/rounds')).toBe('/api/us/rounds');
    expect(endpointOf('/api/us?x=1')).toBe('/api/us');
  });
});

describe('callApi', () => {
  it('reports a refusal once per endpoint and code per page load, so a failing poll is one error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'unavailable', message: 'Try again.' }), { status: 503 })));
    for (let i = 0; i < 3; i += 1) expect(await callApi('/api/us')).toMatchObject({ ok: false, status: 503, error: 'unavailable' });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('error_shown', { kind: 'api_error', status: 503, code: 'unavailable', endpoint: 'GET /api/us' });

    await callApi('/api/us/rounds', { method: 'POST' });
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    await callApi('/api/us');
    await callApi('/api/us');
    expect(track.mock.calls.map(([, p]) => `${p.endpoint} ${p.code}`)).toEqual(['GET /api/us unavailable', 'POST /api/us/rounds unavailable', 'GET /api/us network']);
  });
});
