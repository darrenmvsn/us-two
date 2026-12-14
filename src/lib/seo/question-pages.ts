import { packById, questionsIn, type PackId } from '@/lib/questions/packs';
import { ME, PARTNER, type Question } from '@/lib/questions/types';
import { THIS_OR_THAT_SETS } from '@/lib/this-or-that/sets';

/**
 * The public question lists at `/questions/<slug>`: one page per thing
 * people search for ("deep questions to ask your partner"), each listing a
 * few packs' questions as plain text and handing over to the two ways to
 * play them.
 *
 * Slugs are permanent once shipped: search engines and shared links keep
 * them. Never rename or reuse one; add a new page instead. The heading's
 * count is always the real number of questions listed.
 */

export type QuestionSource = { kind: 'packs'; packs: readonly [PackId, ...PackId[]] } | { kind: 'this-or-that' };

export interface QuestionPage {
  slug: string;
  /** The search phrase, after the count: "deep questions to ask your partner". */
  keyword: string;
  /** The meta description: what is on the page, in a search result's two lines. */
  description: string;
  /** One warm line under the heading. */
  intro: string;
  /** The packs listed, in order; the first is the one played together. */
  source: QuestionSource;
}

const packs = (...ids: [PackId, ...PackId[]]): QuestionSource => ({ kind: 'packs', packs: ids });

export const QUESTION_PAGES: readonly QuestionPage[] = [
  {
    slug: 'questions-for-couples',
    keyword: 'questions for couples',
    description: 'Questions for couples, from easy and funny to the future, money and home. Read them here or play them on one phone, free.',
    intro: 'Easy ones first, then the future, then money and home. Ask them out loud tonight.',
    source: packs('everyday', 'future-us', 'money-home'),
  },
  {
    slug: 'deep-questions-to-ask-your-partner',
    keyword: 'deep questions to ask your partner',
    description: 'Deep questions to ask your partner about love, fears, family and growing together. Read the list or play it on one phone, free.',
    intro: 'For nights when you want a real talk. Take your time, and answer first if you are the one asking.',
    source: packs('deep', 'late-night'),
  },
  {
    slug: 'questions-to-ask-your-boyfriend',
    keyword: 'questions to ask your boyfriend',
    description: 'Funny, sweet and flirty questions to ask your boyfriend on a date, a drive or a lazy night in. Free, no sign-up.',
    intro: 'Funny, sweet and a little flirty. Good for a drive, a date or a lazy night in.',
    source: packs('everyday', 'flirty'),
  },
  {
    slug: 'questions-to-ask-your-girlfriend',
    keyword: 'questions to ask your girlfriend',
    description: 'Flirty, deep and future questions to ask your girlfriend, from first crush to where you two are headed. Free, no sign-up.',
    intro: 'Flirty first, then deeper, then where the two of you are headed.',
    source: packs('flirty', 'deep', 'future-us'),
  },
  {
    slug: 'would-you-rather-questions-for-couples',
    keyword: 'would you rather questions for couples',
    description: 'Would you rather questions for couples: two options, no easy answers. Read them here or play them on one phone, free.',
    intro: 'Two options, no easy answers. Pick one, then explain yourself.',
    source: packs('would-you-rather'),
  },
  {
    slug: 'this-or-that-questions-for-couples',
    keyword: 'this or that questions for couples',
    description: 'This or that questions for couples on date night, food, home, travel and weekends. Pick fast, then count how many you match.',
    intro: 'Pick fast, no thinking. Then count how many you matched.',
    source: { kind: 'this-or-that' },
  },
  {
    slug: 'long-distance-relationship-questions',
    keyword: 'long distance relationship questions',
    description: 'Long distance relationship questions for calls, texts and the days you miss each other. Free list, or play them together.',
    intro: 'For couples in different places. Save one for your next call.',
    source: packs('long-distance'),
  },
  {
    slug: 'first-date-questions',
    keyword: 'first date questions',
    description: 'First date questions that go from easy to real, in the order you would ask them. Free list, no sign-up.',
    intro: 'Easy ones first, real ones later, in the order you would ask them.',
    source: packs('getting-to-know'),
  },
  {
    slug: 'flirty-questions-for-couples',
    keyword: 'flirty questions for couples',
    description: 'Flirty questions for couples: compliments, first crushes and date nights. Read them here or play them on one phone.',
    intro: 'Compliments, crushes and date nights. Expect some blushing.',
    source: packs('flirty'),
  },
  {
    slug: 'late-night-questions',
    keyword: 'late night questions for couples',
    description: 'Late night questions for couples: quiet, honest ones for when the lights are off. Free list, or play them on one phone.',
    intro: 'Quiet questions for when the lights are off.',
    source: packs('late-night'),
  },
  {
    slug: 'questions-about-the-future-for-couples',
    keyword: 'questions about the future for couples',
    description: 'Questions about the future for couples: homes, trips, kids and the far future. Find out if you picture the same thing.',
    intro: 'Homes, trips, kids and plans. Find out if you picture the same thing.',
    source: packs('future-us'),
  },
  {
    slug: 'money-questions-for-couples',
    keyword: 'money questions for couples',
    description: 'Money questions for couples about saving, spending, bills and chores, asked kindly before they turn into a fight.',
    intro: 'Bills, chores and how you live together, asked kindly before they turn into a fight.',
    source: packs('money-home'),
  },
  {
    slug: 'questions-for-best-friends',
    keyword: 'questions for best friends',
    description: 'Questions for best friends: first impressions, inside jokes and the times you showed up. Play them on one phone, free.',
    intro: 'For you and your person who is not your partner.',
    source: packs('best-friends'),
  },
  {
    slug: 'questions-for-siblings',
    keyword: 'questions for siblings',
    description: 'Questions for siblings about growing up together, family stories and what comes next. Play them on one phone, free.',
    intro: 'Growing up together, and what comes next.',
    source: packs('siblings'),
  },
  {
    slug: 'date-night-questions',
    keyword: 'date night questions',
    description: 'Date night questions for couples: flirty ones, would you rather and easy laughs, for dinner, a drive or a night in. Free.',
    intro: 'Flirty first, then would you rather, then easy laughs. Order something and start.',
    source: packs('flirty', 'would-you-rather', 'everyday'),
  },
  {
    slug: 'fun-questions-to-ask-your-partner',
    keyword: 'fun questions to ask your partner',
    description: 'Fun questions to ask your partner: silly, sweet and would you rather, for a drive, a queue or a lazy Sunday. Free, no sign-up.',
    intro: 'Easy laughs first, then two options and no easy answers.',
    source: packs('everyday', 'would-you-rather'),
  },
  {
    slug: 'relationship-questions',
    keyword: 'relationship questions',
    description: 'Relationship questions for couples about love, the future, money, home and time apart. Read the list or play it on one phone, free.',
    intro: 'The big talks, one at a time: who you are, where you are going and how you live.',
    source: packs('deep', 'future-us', 'money-home', 'long-distance'),
  },
];

export function questionPageBySlug(slug: string): QuestionPage | undefined {
  return QUESTION_PAGES.find((page) => page.slug === slug);
}

/** A question as it reads on a list: whole sentence first, its choices (if any) under it. */
export interface ListedQuestion {
  id: string;
  text: string;
  options: readonly string[];
}

/** "Me" and "the partner" options, as read out loud to the person across from you. */
function readableOption(option: string): string {
  if (option === ME) return 'Me';
  if (option === PARTNER) return 'You';
  return option;
}

function lowerFirst(words: string): string {
  // "I", a day's name and an acronym ("TV") keep their capital.
  if (/^(I\b|[A-Z]{2}|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b)/.test(words)) return words;
  return words.charAt(0).toLowerCase() + words.slice(1);
}

/** "a, b or c". */
export function joinWithOr(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;
}

const WOULD_YOU_RATHER = 'Would you rather…';

export function listedQuestion(question: Question): ListedQuestion {
  if (question.kind === 'open') return { id: question.id, text: question.prompt, options: [] };
  const options = question.options.map(readableOption);
  // Eighteen "Would you rather…" lines in a row would read as one; each is written out whole.
  if (question.prompt === WOULD_YOU_RATHER) {
    return { id: question.id, text: `Would you rather ${joinWithOr(options.map(lowerFirst))}?`, options: [] };
  }
  return { id: question.id, text: question.prompt, options };
}

/** Every question the page lists, in order, each once. */
export function listedQuestions(page: QuestionPage): ListedQuestion[] {
  if (page.source.kind === 'this-or-that') {
    return THIS_OR_THAT_SETS.flatMap((set) =>
      set.items.map(([a, b], i) => ({ id: `${set.id}-${i + 1}`, text: `${a} or ${lowerFirst(b)}?`, options: [] })),
    );
  }
  const seen = new Set<string>();
  return page.source.packs
    .flatMap((pack) => questionsIn(pack))
    .filter((question) => (seen.has(question.id) ? false : (seen.add(question.id), true)))
    .map(listedQuestion);
}

/** The page's heading and title, with the real count: "32 deep questions to ask your partner". */
export function questionPageHeading(page: QuestionPage): string {
  return `${listedQuestions(page).length} ${page.keyword}`;
}

/** The page's name in a link: its search phrase, as a sentence. */
export function questionPageName(page: QuestionPage): string {
  return page.keyword.charAt(0).toUpperCase() + page.keyword.slice(1);
}

export interface PlayAction {
  href: string;
  label: string;
}

/** Where the daily game starts: the name field on the landing page. */
export const DAILY_GAME_START = '/#start-form';

/** The two ways to play a page's questions, the main one first. Friends' and siblings' packs are played together only: the daily game is for a couple. */
export function playActions(page: QuestionPage): PlayAction[] {
  if (page.source.kind === 'this-or-that') {
    return [
      { href: '/#tot', label: 'Try a round now' },
      { href: DAILY_GAME_START, label: 'Play on your own phones' },
    ];
  }
  const [first] = page.source.packs;
  const together = { href: `/together/${first}`, label: 'Play these together on one phone' };
  if (packById(first).audience === 'anyone') return [together];
  return [together, { href: DAILY_GAME_START, label: 'Answer one a day on your own phones' }];
}

/** The pack cover card shown when the page is shared or listed (4:5), or null when the page has no pack. */
export function questionPageImage(page: QuestionPage): string | null {
  return page.source.kind === 'packs' ? `/api/together/${page.source.packs[0]}/cards/cover?format=post` : null;
}

/** schema.org `ItemList` of the questions, for search engines to read the list as a list. */
export function questionPageJsonLd(page: QuestionPage, url: string): Record<string, unknown> {
  const questions = listedQuestions(page);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: questionPageHeading(page),
    description: page.description,
    url,
    numberOfItems: questions.length,
    itemListElement: questions.map((question, i) => ({ '@type': 'ListItem', position: i + 1, name: question.text })),
  };
}

/** A JSON-LD script body that cannot close its own `<script>` (Next's JSON-LD guide). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
