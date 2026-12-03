import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const KEY = '0123456789abcdef0123456789abcdef';
const get = (key: string) => GET(new Request(`http://test/${key}.txt`, { headers: { 'x-forwarded-for': '10.2.0.1' } }), { params: Promise.resolve({ key }) });

afterEach(() => vi.unstubAllEnvs());

describe('GET /<key>.txt', () => {
  it('answers the key as text when it is the configured one', async () => {
    vi.stubEnv('INDEXNOW_KEY', KEY);
    const res = await get(KEY);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await res.text()).toBe(KEY);
  });

  it('is a 404 for any other name, and when no key is set', async () => {
    vi.stubEnv('INDEXNOW_KEY', KEY);
    expect((await get('ffffffffffffffffffffffffffffffff')).status).toBe(404);
    vi.stubEnv('INDEXNOW_KEY', '');
    expect((await get(KEY)).status).toBe(404);
  });
});
