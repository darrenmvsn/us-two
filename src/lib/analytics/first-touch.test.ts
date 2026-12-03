import { describe, expect, it } from 'vitest';
import { firstTouchCookieValue, parseFirstTouch } from './first-touch';

describe('first touch cookie', () => {
  it('round-trips source and medium', () => {
    expect(parseFirstTouch(firstTouchCookieValue({ source: 'google', medium: 'organic' }))).toEqual({ source: 'google', medium: 'organic' });
    expect(parseFirstTouch(firstTouchCookieValue({ source: 'newsletter', medium: null }))).toEqual({ source: 'newsletter', medium: null });
  });

  it('refuses anything this app did not write', () => {
    expect(parseFirstTouch(undefined)).toBeNull();
    expect(parseFirstTouch('')).toBeNull();
    expect(parseFirstTouch('a.b.c')).toBeNull();
    expect(parseFirstTouch('Google')).toBeNull();
    expect(parseFirstTouch('x@y.z')).toBeNull();
  });
});
