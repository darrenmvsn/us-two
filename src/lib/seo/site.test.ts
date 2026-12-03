import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_URL, absoluteUrl, siteUrl, siteVerification } from './site';

describe('siteUrl', () => {
  it('defaults to the live site', () => {
    expect(siteUrl({})).toBe(DEFAULT_SITE_URL);
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: 'not a url' })).toBe(DEFAULT_SITE_URL);
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: 'ftp://x.test' })).toBe(DEFAULT_SITE_URL);
  });

  it('takes the origin of the configured address, without a trailing slash', () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: 'https://ustwo.app/' })).toBe('https://ustwo.app');
    expect(absoluteUrl('/questions', { NEXT_PUBLIC_SITE_URL: 'https://ustwo.app' })).toBe('https://ustwo.app/questions');
  });
});

describe('siteVerification', () => {
  it('renders nothing when unset', () => {
    expect(siteVerification({})).toBeUndefined();
    expect(siteVerification({ GOOGLE_SITE_VERIFICATION: ' ' })).toBeUndefined();
  });

  it('passes Google and Bing tokens through', () => {
    expect(siteVerification({ GOOGLE_SITE_VERIFICATION: 'g1', BING_SITE_VERIFICATION: 'b1' })).toEqual({ google: 'g1', other: { 'msvalidate.01': 'b1' } });
  });
});
