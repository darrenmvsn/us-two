import { captureProductEvent } from './capture';
import type { FirstTouch } from './first-touch';
import type { LandingPage } from './landing-pages';
import type { VisitSource } from './visit-source';
import { utcDay } from './visitor-id';

/**
 * The facts Us Two reports, one function each, so call sites pass domain
 * values and never build properties by hand. Fact ids name the row the fact
 * is about, so reporting it twice sends the same uuid.
 */

type Seat = 0 | 1;
type Kind = 'open' | 'pick';

export function reportCoupleStarted(coupleId: string, playerId: string, firstTouch: FirstTouch | null = null): void {
  captureProductEvent({
    event: 'couple_started',
    distinctId: playerId,
    factId: coupleId,
    properties: firstTouch
      ? { first_touch_source: firstTouch.source, ...(firstTouch.medium ? { first_touch_medium: firstTouch.medium } : {}) }
      : {},
  });
}

/** A public page opened from a tagged link or another site: one fact per visitor, page, source and UTC day. */
export function reportVisitAttributed(
  visitor: string,
  landing: { page: LandingPage; pack?: string; slug?: string },
  visit: VisitSource,
  now: Date = new Date(),
): void {
  captureProductEvent({
    event: 'visit_attributed',
    distinctId: visitor,
    factId: [visitor, utcDay(now), landing.page, landing.pack ?? '', landing.slug ?? '', visit.via, visit.source, visit.medium ?? '', visit.campaign ?? '', visit.content ?? ''].join(':'),
    properties: {
      landing: landing.page,
      ...(landing.pack ? { pack: landing.pack } : {}),
      ...(landing.slug ? { page: landing.slug } : {}),
      via: visit.via,
      utm_source: visit.source,
      ...(visit.medium ? { utm_medium: visit.medium } : {}),
      ...(visit.campaign ? { utm_campaign: visit.campaign } : {}),
      ...(visit.content ? { utm_content: visit.content } : {}),
    },
  });
}

export function reportPartnerJoined(coupleId: string, playerId: string, hoursToJoin: number): void {
  captureProductEvent({
    event: 'partner_joined',
    distinctId: playerId,
    factId: coupleId,
    properties: { hours_to_join: Math.max(0, Math.floor(hoursToJoin)) },
  });
}

export function reportQuestionAnswered(
  answerId: string,
  playerId: string,
  fact: { seat: Seat; kind: Kind; pack: string; roundNumber: number },
): void {
  captureProductEvent({
    event: 'question_answered',
    distinctId: playerId,
    factId: answerId,
    properties: { seat: fact.seat, kind: fact.kind, pack: fact.pack, round_number: fact.roundNumber },
  });
}

export function reportRoundRevealed(coupleId: string, roundId: string, fact: { kind: Kind; roundNumber: number; matched: boolean | null }): void {
  captureProductEvent({
    event: 'round_revealed',
    distinctId: coupleId,
    factId: roundId,
    properties: { kind: fact.kind, round_number: fact.roundNumber, matched: fact.matched },
  });
}

export function reportPackChosen(coupleId: string, pack: string, at: Date = new Date()): void {
  captureProductEvent({ event: 'pack_chosen', distinctId: coupleId, factId: `${coupleId}:${pack}:${at.toISOString()}`, properties: { pack } });
}

export function reportThisOrThatPlayed(picksId: string, playerId: string, seat: Seat, set: string): void {
  captureProductEvent({ event: 'this_or_that_played', distinctId: playerId, factId: picksId, properties: { seat, set } });
}

export function reportThisOrThatRevealed(coupleId: string, duelId: string, set: string, matched: number): void {
  captureProductEvent({ event: 'this_or_that_revealed', distinctId: coupleId, factId: duelId, properties: { set, matched } });
}

export function reportCoupleEnded(coupleId: string, roundsRevealed: number): void {
  captureProductEvent({ event: 'couple_ended', distinctId: coupleId, factId: coupleId, properties: { rounds_revealed: roundsRevealed } });
}

export function reportPhoneLinked(linkId: string, playerId: string, addedBy: 'self' | 'partner'): void {
  captureProductEvent({ event: 'phone_linked', distinctId: playerId, factId: linkId, properties: { added_by: addedBy } });
}

export function reportNudgesTurnedOn(subscriptionId: string, playerId: string): void {
  captureProductEvent({ event: 'nudges_turned_on', distinctId: playerId, factId: subscriptionId, properties: {} });
}
