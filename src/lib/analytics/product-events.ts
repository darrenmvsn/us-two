import { captureIdentity, captureProductEvent } from './capture';
import type { VisitActor } from './visits';
import type { FirstTouch } from './first-touch';
import type { LandingPage } from './landing-pages';
import type { VisitSource } from './visit-source';
import { utcDay } from './visitor-id';

/**
 * The facts Us Two reports, one function each, so call sites pass domain
 * values and never build properties by hand. Fact ids name the row the fact
 * is about, so reporting it twice sends the same uuid. Every fact a player
 * causes is sent as that player (the person the browser identifies as), in
 * their couple's group.
 */

type Seat = 0 | 1;
type Kind = 'open' | 'pick';

/** The player who caused a fact, and their couple. */
export interface Actor {
  playerId: string;
  coupleId: string;
}

const as = ({ playerId, coupleId }: Actor) => ({ player: playerId, couple: coupleId });

export function reportCoupleStarted(actor: Actor, firstTouch: FirstTouch | null = null): void {
  captureProductEvent({
    event: 'couple_started',
    actor: as(actor),
    factId: actor.coupleId,
    properties: firstTouch
      ? { first_touch_source: firstTouch.source, ...(firstTouch.medium ? { first_touch_medium: firstTouch.medium } : {}) }
      : {},
  });
}

/**
 * A browser that was browsing anonymously now plays as `playerId`: merge its
 * earlier visits into the player. `factId`: the couple, player or link row
 * that made it so.
 */
export function reportBrowserBecamePlayer(playerId: string, anonymousId: string, factId: string): void {
  captureIdentity(playerId, anonymousId, factId);
}

/**
 * A public page opened from a tagged link or another site: one fact per
 * visitor, page, source and UTC day. Sent as the player when the browser
 * already plays, so it lands on their person; else personless.
 */
export function reportVisitAttributed(
  visitor: VisitActor,
  landing: { page: LandingPage; pack?: string; slug?: string },
  visit: VisitSource,
  now: Date = new Date(),
): void {
  const id = 'player' in visitor ? visitor.player : visitor.visitor;
  const fact = [id, utcDay(now), landing.page, landing.pack ?? '', landing.slug ?? '', visit.via, visit.source];
  captureProductEvent({
    event: 'visit_attributed',
    actor: visitor,
    factId: [...fact, visit.medium ?? '', visit.campaign ?? '', visit.content ?? ''].join(':'),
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

export function reportPartnerJoined(actor: Actor, hoursToJoin: number): void {
  captureProductEvent({
    event: 'partner_joined',
    actor: as(actor),
    factId: actor.coupleId,
    properties: { hours_to_join: Math.max(0, Math.floor(hoursToJoin)) },
  });
}

export function reportQuestionAnswered(answerId: string, actor: Actor, fact: { seat: Seat; kind: Kind; pack: string; roundNumber: number }): void {
  captureProductEvent({
    event: 'question_answered',
    actor: as(actor),
    factId: answerId,
    properties: { seat: fact.seat, kind: fact.kind, pack: fact.pack, round_number: fact.roundNumber },
  });
}

/** Sent as the player whose answer completed the round. */
export function reportRoundRevealed(roundId: string, actor: Actor, fact: { kind: Kind; roundNumber: number; matched: boolean | null }): void {
  captureProductEvent({
    event: 'round_revealed',
    actor: as(actor),
    factId: roundId,
    properties: { kind: fact.kind, round_number: fact.roundNumber, matched: fact.matched },
  });
}

export function reportPackChosen(actor: Actor, pack: string, at: Date = new Date()): void {
  captureProductEvent({ event: 'pack_chosen', actor: as(actor), factId: `${actor.coupleId}:${pack}:${at.toISOString()}`, properties: { pack } });
}

export function reportThisOrThatStarted(duelId: string, actor: Actor, set: string): void {
  captureProductEvent({ event: 'this_or_that_started', actor: as(actor), factId: duelId, properties: { set } });
}

export function reportThisOrThatPlayed(picksId: string, actor: Actor, seat: Seat, set: string): void {
  captureProductEvent({ event: 'this_or_that_played', actor: as(actor), factId: picksId, properties: { seat, set } });
}

/** Sent as the player whose picks completed the set. */
export function reportThisOrThatRevealed(duelId: string, actor: Actor, set: string, matched: number): void {
  captureProductEvent({ event: 'this_or_that_revealed', actor: as(actor), factId: duelId, properties: { set, matched } });
}

export function reportCoupleEnded(actor: Actor, roundsRevealed: number): void {
  captureProductEvent({ event: 'couple_ended', actor: as(actor), factId: actor.coupleId, properties: { rounds_revealed: roundsRevealed } });
}

export function reportPhoneLinkMade(linkId: string, actor: Actor, linkFor: 'me' | 'partner'): void {
  captureProductEvent({ event: 'phone_link_made', actor: as(actor), factId: linkId, properties: { for: linkFor } });
}

export function reportOtherPhonesSignedOut(actor: Actor, at: Date = new Date()): void {
  captureProductEvent({ event: 'other_phones_signed_out', actor: as(actor), factId: `${actor.playerId}:${at.toISOString()}`, properties: {} });
}

/** Sent as the player who now has the new phone. */
export function reportPhoneLinked(linkId: string, actor: Actor, addedBy: 'self' | 'partner'): void {
  captureProductEvent({ event: 'phone_linked', actor: as(actor), factId: linkId, properties: { added_by: addedBy } });
}

export function reportNudgesTurnedOn(subscriptionId: string, actor: Actor): void {
  captureProductEvent({ event: 'nudges_turned_on', actor: as(actor), factId: subscriptionId, properties: {} });
}
