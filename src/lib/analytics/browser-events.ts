/**
 * The events only the browser can see (a link shared, a card swiped, a dead
 * end shown), each with its closed property list, written in the taxonomy's
 * own notation (`analytics/taxonomy.json`): `string`, `number`, `boolean`, or
 * `a|b|c` for one of a set. The types below are derived from it, so a call
 * site cannot send a property the taxonomy does not list. No imports: the
 * browser bundle reads this file.
 *
 * Facts the server owns (a couple started, a round revealed) are never sent
 * from here; they are `event-catalog.ts`'s.
 */
export const BROWSER_EVENTS = {
  /** An invite, nudge or sign-in link left the phone: through the share sheet, or copied. */
  link_shared: {
    link: 'invite|nudge|phone_link|partner_phone_link|this_or_that_turn',
    method: 'share_sheet|clipboard',
  },
  /** A result picture was shared through the share sheet, or saved where a phone cannot share files. */
  card_shared: { card: 'round|this_or_that', method: 'share_sheet|download' },
  /** Someone opened a partner's invite link. `in_game`: this phone already plays in another game. */
  invite_opened: { state: 'open|taken|not_found', in_game: 'boolean' },
  /** Someone opened a one-time link to sign a phone in. */
  phone_link_opened: { state: 'open|expired|not_found|partner_phone', in_game: 'boolean' },
  /** Today's question was on screen, waiting for this player's answer. */
  question_viewed: { kind: 'open|pick', pack: 'string', round_number: 'number' },
  /** This player saw a revealed round: both answers side by side. */
  round_reveal_viewed: { kind: 'open|pick', round_number: 'number' },
  /** Pressed Next question after a reveal (the first day's extra questions). */
  next_question_clicked: { round_number: 'number' },
  /** This player saw a finished This or that set's score. */
  this_or_that_reveal_viewed: { set: 'string', matched: 'number' },
  /** The offer to turn nudges on was shown (only where the phone can take them). */
  nudge_offer_viewed: { placement: 'today|this_or_that' },
  /** Pressed the nudges switch, and what the phone answered. */
  nudges_toggled: { to: 'on|off', outcome: 'done|blocked|dismissed|failed', placement: 'today|this_or_that|settings' },
  /** A Together card was on screen (one phone, both of you). `card_number` counts from 1. */
  together_card_viewed: { pack: 'string', card_number: 'number', total: 'number' },
  /** The last card of a Together pack was passed. */
  together_pack_finished: { pack: 'string', total: 'number' },
  /** Finished the three-pair This or that taster on the landing page. */
  landing_demo_finished: { matched: 'number', total: 'number' },
  /** Pressed the phone's sticky "Start ours" bar on the landing page. */
  start_cta_clicked: { placement: 'sticky_bar' },
  /** A page that leads nowhere: an unknown page, a used link, or no questions left. */
  dead_end_reached: {
    kind: 'not_found|invite_taken|invite_not_found|invite_in_other_game|phone_link_expired|phone_link_not_found|phone_link_partner_phone|out_of_questions',
  },
  /**
   * An error the player saw. `page_error`: a page failed to render; `api_error`:
   * a request was refused (`code` the API's error slug, `endpoint` the route with
   * ids as `:id`); `share_failed`/`card_failed`: a link or picture could not be sent.
   */
  error_shown: { kind: 'page_error|api_error|share_failed|card_failed', status: 'number', code: 'string', endpoint: 'string', message: 'string' },
} as const;

type Split<S extends string> = S extends `${infer Head}|${infer Rest}` ? Head | Split<Rest> : S;
type ValueOf<Spec> = Spec extends 'string' ? string : Spec extends 'number' ? number : Spec extends 'boolean' ? boolean : Spec extends string ? Split<Spec> : never;

type Specs = typeof BROWSER_EVENTS;
export type BrowserEventName = keyof Specs;
/** Every property is optional where the taxonomy allows leaving it out: `error_shown`'s detail fields. */
export type BrowserEventProperties<E extends BrowserEventName> = E extends 'error_shown'
  ? { kind: ValueOf<Specs[E]['kind']> } & Partial<{ [P in Exclude<keyof Specs[E], 'kind'>]: ValueOf<Specs[E][P]> }>
  : { [P in keyof Specs[E]]: ValueOf<Specs[E][P]> };
