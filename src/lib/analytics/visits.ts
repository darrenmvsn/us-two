import { z } from 'zod';
import { isPackId, packById } from '@/lib/questions/packs';
import { questionPageBySlug } from '@/lib/seo/question-pages';
import { togetherPacks } from '@/lib/together/deck';
import { LANDING_PAGES, type LandingPage } from './landing-pages';
import { reportVisitAttributed } from './product-events';
import { visitSource, type VisitSource } from './visit-source';

/**
 * A visit beacon from a public page (`VisitBeacon`): which page, and what the
 * browser knew of how it got there (`location.search`, `document.referrer`).
 * Sent only when there may be something to credit; never carries an id.
 */
export const visitSchema = z.strictObject({
  landing: z.enum(LANDING_PAGES),
  pack: z.string().max(40).optional(),
  page: z.string().max(80).optional(),
  search: z.string().max(2048),
  referrer: z.string().max(2048),
});

export type VisitInput = z.infer<typeof visitSchema>;

/** Who visited: a browser that already plays (its player), or one that does not yet (an anonymous id or a daily hash). */
export type VisitActor = { player: string } | { visitor: string };

export type VisitResult = { kind: 'invalid'; message: string } | { kind: 'unattributed' } | { kind: 'attributed'; source: VisitSource };

/** The landing as the event names it, or null when the page it names does not exist. */
function landingOf(input: VisitInput): { page: LandingPage; pack?: string; slug?: string } | null {
  switch (input.landing) {
    case 'together_pack': {
      if (input.page !== undefined || !input.pack || !isPackId(input.pack)) return null;
      return togetherPacks().includes(packById(input.pack)) ? { page: input.landing, pack: input.pack } : null;
    }
    case 'question_list':
      if (input.pack !== undefined || !input.page || !questionPageBySlug(input.page)) return null;
      return { page: input.landing, slug: input.page };
    case 'home':
    case 'together':
    case 'questions':
      return input.pack === undefined && input.page === undefined ? { page: input.landing } : null;
  }
}

/**
 * Credit a visit to the tagged link or the site it came from, if any.
 * `ownHosts` are this site's hosts, whose links are a visitor moving between
 * our own pages, not arriving.
 */
export function recordVisit(input: VisitInput, ctx: { visitor: VisitActor; ownHosts: readonly string[]; now?: Date }): VisitResult {
  const landing = landingOf(input);
  if (!landing) return { kind: 'invalid', message: 'No such page.' };
  const source = visitSource({ search: input.search, referrer: input.referrer, ownHosts: ctx.ownHosts });
  if (!source) return { kind: 'unattributed' };
  reportVisitAttributed(ctx.visitor, landing, source, ctx.now);
  return { kind: 'attributed', source };
}
