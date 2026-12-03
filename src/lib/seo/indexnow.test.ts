import { describe, expect, it } from 'vitest';
import { indexNowKey, indexNowKeyFile } from './indexnow';

const KEY = '0123456789abcdef0123456789abcdef';

describe('IndexNow key', () => {
  it('is off when unset or malformed', () => {
    expect(indexNowKey({})).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: 'short' })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: 'has spaces in it' })).toBeNull();
    expect(indexNowKeyFile(KEY, {})).toBeNull();
  });

  it('serves the key only under its own name', () => {
    expect(indexNowKeyFile(KEY, { INDEXNOW_KEY: KEY })).toBe(KEY);
    expect(indexNowKeyFile('ffffffffffffffffffffffffffffffff', { INDEXNOW_KEY: KEY })).toBeNull();
  });
});
