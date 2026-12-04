import { describe, expect, it } from 'vitest';
import { firstTouchOf } from './browser-first-touch';

describe('firstTouchOf', () => {
  it('keeps the utm tags, the referring site and the landing path', () => {
    expect(firstTouchOf({ search: '?utm_source=tiktok&utm_medium=social&utm_campaign=launch&utm_content=n01', pathname: '/questions/deep' }, 'https://www.tiktok.com/@ustwo')).toEqual({
      first_utm_source: 'tiktok',
      first_utm_medium: 'social',
      first_utm_campaign: 'launch',
      first_utm_content: 'n01',
      first_referrer: 'https://www.tiktok.com/@ustwo',
      first_referring_domain: 'www.tiktok.com',
      first_landing_path: '/questions/deep',
    });
  });

  it('calls a visit with no referrer direct and leaves out absent tags', () => {
    expect(firstTouchOf({ search: '', pathname: '/' }, '')).toEqual({ first_referrer: '$direct', first_referring_domain: '$direct', first_landing_path: '/' });
    expect(firstTouchOf({ search: '?utm_source=', pathname: '/' }, 'not a url')).toEqual({ first_referrer: '$direct', first_referring_domain: '$direct', first_landing_path: '/' });
  });
});
