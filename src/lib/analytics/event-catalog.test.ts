import { describe, expect, it } from 'vitest';
import { ANALYTICS_EVENTS, AnalyticsVocabularyError } from './index';
import { validateEventProperties } from './event-catalog';

describe('event vocabulary', () => {
  it('includes the visit and the first-touch channel', () => {
    expect(ANALYTICS_EVENTS).toContain('visit_attributed');
    expect(validateEventProperties('couple_started', {})).toEqual({});
    expect(validateEventProperties('couple_started', { first_touch_source: 'google', first_touch_medium: 'organic' })).toEqual({
      first_touch_source: 'google',
      first_touch_medium: 'organic',
    });
  });

  it('takes a visit as slugs only', () => {
    const ok = { landing: 'questions', via: 'referrer', utm_source: 'chatgpt', utm_medium: 'organic' };
    expect(validateEventProperties('visit_attributed', ok)).toEqual(ok);
    expect(() => validateEventProperties('visit_attributed', { ...ok, utm_source: 'a@b.com' })).toThrow(AnalyticsVocabularyError);
    expect(() => validateEventProperties('visit_attributed', { ...ok, landing: 'us' })).toThrow(AnalyticsVocabularyError);
    expect(() => validateEventProperties('visit_attributed', { ...ok, referrer: 'https://x' })).toThrow(/unknown properties referrer/);
  });
});
