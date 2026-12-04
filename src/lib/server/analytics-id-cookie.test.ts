import { describe, expect, it } from 'vitest';
import { analyticsIdOf } from './analytics-id-cookie';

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
