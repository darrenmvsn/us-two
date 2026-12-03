import { describe, expect, it } from 'vitest';
import { classifyReferrer, visitSource, visitTagsFrom } from './visit-source';

const OWN = ['us-two-silk.vercel.app', 'localhost'];
const from = (referrer: string) => classifyReferrer(referrer, OWN);

describe('classifyReferrer', () => {
  it.each([
    ['https://www.google.com/', 'google', 'organic'],
    ['https://www.google.co.uk/', 'google', 'organic'],
    ['https://google.com.au/search?q=x', 'google', 'organic'],
    ['android-app://com.google.android.googlequicksearchbox/', 'google', 'organic'],
    ['https://www.bing.com/', 'bing', 'organic'],
    ['https://cn.bing.com/', 'bing', 'organic'],
    ['https://duckduckgo.com/', 'duckduckgo', 'organic'],
    ['https://search.yahoo.com/', 'yahoo', 'organic'],
    ['https://www.ecosia.org/', 'ecosia', 'organic'],
    ['https://chatgpt.com/', 'chatgpt', 'organic'],
    ['https://chat.openai.com/', 'chatgpt', 'organic'],
    ['https://www.perplexity.ai/', 'perplexity', 'organic'],
    ['https://www.tiktok.com/', 'tiktok', 'social'],
    ['https://l.instagram.com/', 'instagram', 'social'],
    ['https://lm.facebook.com/', 'facebook', 'social'],
    ['https://www.pinterest.com.au/', 'pinterest', 'social'],
    ['https://pin.it/abc', 'pinterest', 'social'],
    ['https://out.reddit.com/', 'reddit', 'social'],
    ['https://t.co/xyz', 'x', 'social'],
    ['https://x.com/', 'x', 'social'],
    ['https://m.youtube.com/', 'youtube', 'social'],
    ['https://youtu.be/', 'youtube', 'social'],
    ['https://someblog.example/post', 'other', 'referral'],
    ['https://mail.google.com/', 'other', 'referral'],
    ['https://notgoogle.com/', 'other', 'referral'],
  ])('%s is %s, %s', (referrer, source, medium) => {
    expect(from(referrer)).toEqual({ via: 'referrer', source, medium, campaign: null, content: null });
  });

  it('ignores an empty, unreadable or own-site referrer', () => {
    expect(from('')).toBeNull();
    expect(classifyReferrer(null, OWN)).toBeNull();
    expect(from('not a url')).toBeNull();
    expect(from('javascript:alert(1)')).toBeNull();
    expect(from('https://us-two-silk.vercel.app/together')).toBeNull();
    expect(from('http://localhost:3000/')).toBeNull();
  });
});

describe('visitTagsFrom', () => {
  it('reads utm tags as slugs', () => {
    expect(visitTagsFrom('?utm_source=TikTok&utm_medium=social&utm_campaign=launch-1&utm_content=deep')).toEqual({
      via: 'tag',
      source: 'tiktok',
      medium: 'social',
      campaign: 'launch-1',
      content: 'deep',
    });
  });

  it('needs a source, and drops anything that is not a slug or is repeated', () => {
    expect(visitTagsFrom('?utm_medium=social')).toBeNull();
    expect(visitTagsFrom('')).toBeNull();
    expect(visitTagsFrom('?utm_source=a%40b.com')).toBeNull();
    expect(visitTagsFrom('?utm_source=a&utm_source=b')).toBeNull();
    expect(visitTagsFrom('?utm_source=ig&utm_campaign=https%3A%2F%2Fx')).toEqual({ via: 'tag', source: 'ig', medium: null, campaign: null, content: null });
  });
});

describe('visitSource', () => {
  it('prefers the tag over the referrer', () => {
    expect(visitSource({ search: '?utm_source=tiktok', referrer: 'https://www.google.com/', ownHosts: OWN })?.source).toBe('tiktok');
    expect(visitSource({ search: '', referrer: 'https://www.google.com/', ownHosts: OWN })?.source).toBe('google');
    expect(visitSource({ search: '', referrer: '', ownHosts: OWN })).toBeNull();
  });
});
