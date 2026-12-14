import { describe, expect, it } from 'vitest';
import { PACKS, isPackId, questionsIn } from '@/lib/questions/packs';
import { THIS_OR_THAT_SETS } from '@/lib/this-or-that/sets';
import {
  QUESTION_PAGES,
  joinWithOr,
  jsonLdScript,
  listedQuestion,
  listedQuestions,
  playActions,
  questionPageBySlug,
  questionPageHeading,
  questionPageImage,
  questionPageJsonLd,
  questionPageName,
} from './question-pages';

/**
 * Shipped slugs are permanent (search engines and shared links keep them).
 * Adding a page appends here; removing or renaming one fails this test.
 */
const SHIPPED_SLUGS = [
  'questions-for-couples',
  'deep-questions-to-ask-your-partner',
  'questions-to-ask-your-boyfriend',
  'questions-to-ask-your-girlfriend',
  'would-you-rather-questions-for-couples',
  'this-or-that-questions-for-couples',
  'long-distance-relationship-questions',
  'first-date-questions',
  'flirty-questions-for-couples',
  'late-night-questions',
  'questions-about-the-future-for-couples',
  'money-questions-for-couples',
  'questions-for-best-friends',
  'questions-for-siblings',
  'date-night-questions',
  'fun-questions-to-ask-your-partner',
  'relationship-questions',
];

describe('question pages', () => {
  it('keeps every shipped slug, each once, as a lower-case URL slug', () => {
    const slugs = QUESTION_PAGES.map((page) => page.slug);
    expect(slugs).toEqual(expect.arrayContaining(SHIPPED_SLUGS));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('lists only packs that exist, and lists every pack somewhere', () => {
    const listed = new Set<string>();
    for (const page of QUESTION_PAGES) {
      if (page.source.kind !== 'packs') continue;
      for (const pack of page.source.packs) {
        expect(isPackId(pack)).toBe(true);
        listed.add(pack);
      }
    }
    expect([...listed].sort()).toEqual(PACKS.map((p) => p.id).sort());
  });

  it("never repeats another page's exact list (a copy is thin to a search engine)", () => {
    const lists = QUESTION_PAGES.map((page) => (page.source.kind === 'packs' ? [...page.source.packs].sort().join('+') : page.source.kind));
    expect(new Set(lists).size).toBe(lists.length);
  });

  it('writes a description that fits a search result and a one-line intro', () => {
    for (const page of QUESTION_PAGES) {
      expect(page.description.length, page.slug).toBeGreaterThan(70);
      expect(page.description.length, page.slug).toBeLessThanOrEqual(160);
      expect(page.intro.length, page.slug).toBeLessThanOrEqual(120);
    }
  });

  it('heads each page with the real count', () => {
    const deep = questionPageBySlug('deep-questions-to-ask-your-partner')!;
    expect(questionPageHeading(deep)).toBe(`${questionsIn('deep').length + questionsIn('late-night').length} deep questions to ask your partner`);
    const tot = questionPageBySlug('this-or-that-questions-for-couples')!;
    const pairs = THIS_OR_THAT_SETS.reduce((n, set) => n + set.items.length, 0);
    expect(questionPageHeading(tot)).toBe(`${pairs} this or that questions for couples`);
    expect(listedQuestions(tot)[0]!.text).toBe('Dinner out or cook at home?');
  });

  it('lists a question shared by two packs once', () => {
    const page = { ...questionPageBySlug('questions-for-couples')!, source: { kind: 'packs' as const, packs: ['deep', 'deep'] as const } };
    expect(listedQuestions(page)).toHaveLength(questionsIn('deep').length);
  });

  it('is unknown for any other slug', () => {
    expect(questionPageBySlug('questions')).toBeUndefined();
  });
});

describe('listedQuestion', () => {
  it('reads "Me" and the partner as me and you', () => {
    expect(listedQuestion({ id: 'x', kind: 'pick', prompt: 'Who is funnier?', options: ['@me', '@partner', 'Neither'] })).toEqual({
      id: 'x',
      text: 'Who is funnier?',
      options: ['Me', 'You', 'Neither'],
    });
  });

  it('writes a would you rather out whole', () => {
    expect(listedQuestion({ id: 'w', kind: 'pick', prompt: 'Would you rather…', options: ['Have a big wedding', 'Elope', 'Skip weddings altogether'] }).text).toBe(
      'Would you rather have a big wedding, elope or skip weddings altogether?',
    );
  });

  it('keeps an open question as it is', () => {
    expect(listedQuestion({ id: 'o', kind: 'open', prompt: 'When do you feel most loved?' })).toEqual({ id: 'o', text: 'When do you feel most loved?', options: [] });
  });

  it('joins with commas and or', () => {
    expect(joinWithOr([])).toBe('');
    expect(joinWithOr(['a'])).toBe('a');
    expect(joinWithOr(['a', 'b'])).toBe('a or b');
    expect(joinWithOr(['a', 'b', 'c'])).toBe('a, b or c');
  });

  it('keeps the capital on a day and an acronym', () => {
    const tot = listedQuestions(questionPageBySlug('this-or-that-questions-for-couples')!);
    expect(tot.map((q) => q.text)).toContain('Sunday reset or Sunday scaries?');
    expect(tot.map((q) => q.text)).toContain('Big TV or no TV?');
  });
});

describe('play actions', () => {
  it('plays a couple page on one phone first, then the daily game', () => {
    expect(playActions(questionPageBySlug('deep-questions-to-ask-your-partner')!)).toEqual([
      { href: '/together/deep', label: 'Play these together on one phone' },
      { href: '/#start-form', label: 'Answer one a day on your own phones' },
    ]);
  });

  it('never offers the daily game for friends or siblings', () => {
    expect(playActions(questionPageBySlug('questions-for-siblings')!).map((a) => a.href)).toEqual(['/together/siblings']);
  });

  it('sends This or that to the try-it round and the game', () => {
    expect(playActions(questionPageBySlug('this-or-that-questions-for-couples')!).map((a) => a.href)).toEqual(['/#tot', '/#start-form']);
  });
});

describe('share image and structured data', () => {
  it('uses the first pack cover, and none for This or that', () => {
    expect(questionPageImage(questionPageBySlug('first-date-questions')!)).toBe('/api/together/getting-to-know/cards/cover?format=post');
    expect(questionPageImage(questionPageBySlug('this-or-that-questions-for-couples')!)).toBeNull();
  });

  it('describes the list as an ItemList, numbered from 1', () => {
    const page = questionPageBySlug('flirty-questions-for-couples')!;
    const ld = questionPageJsonLd(page, 'https://x.test/questions/flirty-questions-for-couples') as {
      numberOfItems: number;
      itemListElement: { position: number; name: string }[];
    };
    expect(ld.numberOfItems).toBe(questionsIn('flirty').length);
    expect(ld.itemListElement[0]).toEqual({ '@type': 'ListItem', position: 1, name: 'What was the moment you first found me attractive?' });
  });

  it('cannot close its own script tag', () => {
    expect(jsonLdScript({ name: '</script><b>' })).not.toContain('<');
  });
});

describe('questionPageName', () => {
  it('is the search phrase as a sentence', () => {
    expect(questionPageName(questionPageBySlug('first-date-questions')!)).toBe('First date questions');
  });
});
