import { describe, expect, it } from 'vitest';
import { DEFAULT_POSTHOG_HOST, readAnalyticsConfig } from './analytics-config';
import { DEFAULT_POSTHOG_PROJECT_TOKEN, analyticsEnv, formatAnalyticsId, parseAnalyticsId } from './public-config';

describe('readAnalyticsConfig', () => {
  it('sends with the committed public token when the variable is unset or blank', () => {
    expect(DEFAULT_POSTHOG_PROJECT_TOKEN).toMatch(/^phc_\w{20,}$/);
    for (const env of [{}, { POSTHOG_PROJECT_TOKEN: '  ' }]) {
      expect(readAnalyticsConfig(env)).toEqual({
        kind: 'configured',
        config: { projectToken: DEFAULT_POSTHOG_PROJECT_TOKEN, host: DEFAULT_POSTHOG_HOST },
      });
    }
  });

  it('is off when the variable says off', () => {
    expect(readAnalyticsConfig({ POSTHOG_PROJECT_TOKEN: 'off' })).toEqual({ kind: 'not_configured' });
    expect(readAnalyticsConfig({ POSTHOG_PROJECT_TOKEN: ' OFF ' })).toEqual({ kind: 'not_configured' });
  });

  it('defaults the host to PostHog US, also for a blank POSTHOG_HOST', () => {
    for (const env of [{ POSTHOG_PROJECT_TOKEN: 'phc_abcdefgh' }, { POSTHOG_PROJECT_TOKEN: 'phc_abcdefgh', POSTHOG_HOST: '' }]) {
      expect(readAnalyticsConfig(env)).toEqual({
        kind: 'configured',
        config: { projectToken: 'phc_abcdefgh', host: DEFAULT_POSTHOG_HOST },
      });
    }
  });

  it('takes an EU host and strips its trailing slash', () => {
    expect(readAnalyticsConfig({ POSTHOG_PROJECT_TOKEN: 'phc_abcdefgh', POSTHOG_HOST: 'https://eu.i.posthog.com/' })).toEqual({
      kind: 'configured',
      config: { projectToken: 'phc_abcdefgh', host: 'https://eu.i.posthog.com' },
    });
  });

  it('refuses a host that is not https and a token with spaces, naming the variable', () => {
    expect(readAnalyticsConfig({ POSTHOG_PROJECT_TOKEN: 'phc_abcdefgh', POSTHOG_HOST: 'http://eu.i.posthog.com' })).toMatchObject({
      kind: 'invalid',
      variable: 'POSTHOG_HOST',
    });
    expect(readAnalyticsConfig({ POSTHOG_PROJECT_TOKEN: 'phc_ab cdefgh' })).toMatchObject({
      kind: 'invalid',
      variable: 'POSTHOG_PROJECT_TOKEN',
    });
  });
});

describe('analyticsEnv', () => {
  it('takes production and preview from the platform and calls everything else development', () => {
    expect(analyticsEnv('production')).toBe('production');
    expect(analyticsEnv('preview')).toBe('preview');
    for (const value of ['development', '', undefined, 'staging']) expect(analyticsEnv(value)).toBe('development');
  });
});

describe('analytics id cookie', () => {
  it('round-trips an anonymous and a player id and refuses anything else', () => {
    for (const id of [{ kind: 'anonymous', id: '0193c2d1-7b8a-7c3e-9f00-1234567890ab' }, { kind: 'player', id: 'cmabc123def456ghi789' }] as const) {
      expect(parseAnalyticsId(formatAnalyticsId(id))).toEqual(id);
    }
    for (const bad of [undefined, '', 'x.abcdefgh', 'a.short', 'a.has space1', 'p.a.b.c', 'a.<script>abc']) expect(parseAnalyticsId(bad)).toBeNull();
  });
});
