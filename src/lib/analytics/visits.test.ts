import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setAnalyticsTransportForTests, type AnalyticsEnvelope } from './index';
import { recordVisit, type VisitInput } from './visits';

const sent: AnalyticsEnvelope[] = [];
beforeEach(() => {
  sent.length = 0;
  setAnalyticsTransportForTests(async (envelope) => {
    sent.push(envelope);
  });
});
afterEach(() => setAnalyticsTransportForTests(null));

const ctx = { visitor: { visitor: 'v_0123456789abcdef0123456789abcdef' }, ownHosts: ['us-two-silk.vercel.app'], now: new Date('2026-12-03T10:00:00Z') };
const visit = (input: Partial<VisitInput>): VisitInput => ({ landing: 'home', search: '', referrer: '', ...input });

describe('recordVisit', () => {
  it('credits a search engine, as organic, with the page it landed on', async () => {
    const result = recordVisit(visit({ landing: 'question_list', page: 'first-date-questions', referrer: 'https://www.google.com/' }), ctx);
    expect(result).toMatchObject({ kind: 'attributed', source: { source: 'google', medium: 'organic' } });
    await new Promise((r) => setTimeout(r, 0));
    expect(sent).toHaveLength(1);
    expect(sent[0]!.event).toBe('visit_attributed');
    expect(sent[0]!.properties).toMatchObject({ landing: 'question_list', page: 'first-date-questions', via: 'referrer', utm_source: 'google', utm_medium: 'organic' });
  });

  it('credits a tagged link with its tags and the pack', async () => {
    recordVisit(visit({ landing: 'together_pack', pack: 'deep', search: '?utm_source=tiktok&utm_campaign=deep-1' }), ctx);
    await new Promise((r) => setTimeout(r, 0));
    expect(sent[0]!.properties).toMatchObject({ landing: 'together_pack', pack: 'deep', via: 'tag', utm_source: 'tiktok', utm_campaign: 'deep-1' });
    expect(sent[0]!.properties).not.toHaveProperty('utm_medium');
  });

  it('reports the same visit twice as one fact', async () => {
    recordVisit(visit({ referrer: 'https://www.bing.com/' }), ctx);
    recordVisit(visit({ referrer: 'https://www.bing.com/' }), ctx);
    await new Promise((r) => setTimeout(r, 0));
    expect(sent[0]!.uuid).toBe(sent[1]!.uuid);
  });

  it('sends nothing for a visit with nothing to credit', async () => {
    expect(recordVisit(visit({ referrer: 'https://us-two-silk.vercel.app/' }), ctx)).toEqual({ kind: 'unattributed' });
    await new Promise((r) => setTimeout(r, 0));
    expect(sent).toHaveLength(0);
  });

  it('refuses a page that does not exist, or a pack on the wrong page', () => {
    expect(recordVisit(visit({ landing: 'together_pack', pack: 'nope' }), ctx).kind).toBe('invalid');
    expect(recordVisit(visit({ landing: 'question_list', page: 'nope' }), ctx).kind).toBe('invalid');
    expect(recordVisit(visit({ landing: 'home', pack: 'deep' }), ctx).kind).toBe('invalid');
    expect(recordVisit(visit({ landing: 'question_list' }), ctx).kind).toBe('invalid');
  });
});
