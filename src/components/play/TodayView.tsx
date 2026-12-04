'use client';

import { ArrowLeftRight, Check, Flame, Heart, Lock, MessageCircleHeart, Target } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Avatar, CouplePair, EmptySeat } from '@/components/art/Avatar';
import { HeartBurst } from '@/components/art/HeartBurst';
import { InviteArt } from '@/components/art/InviteArt';
import { SealedNote } from '@/components/art/SealedNote';
import type { HomeView } from '@/lib/couple/game';
import { track } from '@/lib/client/analytics';
import { callApi } from '@/lib/client/api';
import { usePoll } from '@/lib/client/use-poll';
import { useTrackOnce } from '@/lib/client/use-track';
import { APP_NAME } from '@/lib/brand';
import { NudgeOffer } from './NudgeToggle';
import { OpenForm } from './OpenForm';
import { PickForm } from './PickForm';
import { Reveal } from './Reveal';
import { ShareCard } from './ShareCard';
import { InviteLink } from './InviteLink';
import { ShareLink } from './ShareLink';

const POLL_MS = 5_000;
/** A guess score of 0 of 1 reads as a verdict; show it once there are a few. */
const MIN_GUESSES_SHOWN = 3;

function hoursFrom(ms: number): string {
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.max(1, Math.round((ms % 3_600_000) / 60_000));
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
}

export function TodayView({ initial, nudgeKey }: { initial: HomeView; nudgeKey: string | null }) {
  const router = useRouter();
  const [home, setHome] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const partnerName = home.partner?.name ?? 'your partner';
  const round = home.round;

  async function refresh() {
    const result = await callApi<HomeView>('/api/us');
    if (!result.ok) {
      // The game was ended on the other phone: the server sends this one home.
      if (result.status === 401) router.refresh();
      return;
    }
    // The header's avatars are drawn on the server: redraw them once the partner joins.
    if (!home.partner && result.data.partner) router.refresh();
    setHome(result.data);
  }

  useTrackOnce(round?.state === 'answer' ? round.id : null, 'question_viewed', {
    kind: round?.question.kind ?? 'open',
    pack: home.pack.id,
    round_number: round?.number ?? 0,
  });
  useTrackOnce(round?.state === 'revealed' ? round.id : null, 'round_reveal_viewed', { kind: round?.question.kind ?? 'open', round_number: round?.number ?? 0 });
  // The pack is used up: the server says so in `next`, whatever the last round shows.
  useTrackOnce(home.next.kind === 'all_answered' ? home.pack.id : null, 'dead_end_reached', { kind: 'out_of_questions' });

  // Watch for the partner joining or answering (so "Sam has answered" shows up live); stop once there is nothing to wait for.
  usePoll(!home.partner || round?.state === 'waiting' || (round?.state === 'answer' && !round.partnerIn), POLL_MS, refresh);

  async function openNext() {
    if (round) track('next_question_clicked', { round_number: round.number });
    setBusy(true);
    setError(null);
    const result = await callApi('/api/us/rounds', { method: 'POST' });
    // not_yet: the other phone already opened it, and the refresh shows it.
    if (!result.ok && result.error !== 'not_yet') setError(result.message);
    await refresh();
    setBusy(false);
  }

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const result = await callApi('/api/us/answers', { method: 'POST', body });
    if (!result.ok && result.error !== 'already_answered' && result.error !== 'not_current') setError(result.message);
    await refresh();
    setBusy(false);
  }

  const invite = !home.partner && home.inviteCode ? home.inviteCode : null;
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_288px] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-6 min-w-0">
        <Chips home={home} partnerName={partnerName} />

        {invite && round?.state !== 'waiting' ? <PhoneInvite code={invite} primary={round?.state !== 'answer'} /> : null}

        {round ? (
          <section key={round.id} className="panel divide-rows anim-rise" aria-labelledby="question">
            <div className="p-5 flex flex-col gap-2">
              <p className="eyebrow flex items-center gap-1.5">
                <Heart className="size-3.5 text-accent fill-accent" aria-hidden="true" />
                <span>
                  Question <span className="num">{round.number}</span> · {home.pack.title}
                </span>
              </p>
              <h1 id="question" className="text-display display">
                {round.question.prompt}
              </h1>
            </div>
            {round.state === 'answer' && round.partnerIn ? <PartnerAnswered partnerName={partnerName} /> : null}
            <div className="p-5">
              {round.state === 'answer' ? (
                round.question.kind === 'pick' ? (
                  <PickForm
                    key={round.id}
                    options={round.question.options}
                    myName={home.me.name}
                    partnerName={partnerName}
                    busy={busy}
                    onSubmit={(choice, guess) => send({ kind: 'pick', roundId: round.id, choice, guess })}
                  />
                ) : (
                  <OpenForm key={round.id} partnerName={partnerName} busy={busy} onSubmit={(text) => send({ kind: 'open', roundId: round.id, text })} />
                )
              ) : round.state === 'waiting' ? (
                <Waiting myName={home.me.name} partnerName={partnerName} hasPartner={Boolean(home.partner)} invite={invite} nudgeKey={nudgeKey} />
              ) : (
                <>
                  <Reveal round={round} myName={home.me.name} partnerName={partnerName} animate />
                  {round.matched ? <HeartBurst onceKey={round.id} /> : null}
                </>
              )}
            </div>
            {round.state === 'revealed' ? (
              <NextUp home={home} busy={busy} onOpen={openNext} share={<ShareCard src={`/api/us/rounds/${round.id}/card`} fileName={`us-two-question-${round.number}.png`} label="Share this one" card="round" />} />
            ) : null}
            {error ? (
              <p role="alert" className="p-5 text-caption text-accent-text">
                {error}
              </p>
            ) : null}
          </section>
        ) : (
          <section className="panel p-6 flex flex-col items-center text-center gap-3">
            <SealedNote className="w-36" />
            <p className="text-secondary">You have answered every question we have. New ones are on the way.</p>
            <Link href="/us/this-or-that" className="btn btn-outline btn-block sm:self-center">
              Play This or that
            </Link>
          </section>
        )}
      </div>

      <aside className="hidden lg:flex flex-col gap-4 sticky top-20">
        {invite ? (
          <section className="panel p-5 flex flex-col gap-3" aria-labelledby="invite-wide">
            <InviteArt className="w-32 self-center" />
            <InviteHeading id="invite-wide" />
            <InviteLink code={invite} primary={round?.state !== 'answer'} qr />
          </section>
        ) : (
          <UsSummary home={home} partnerName={partnerName} />
        )}
      </aside>
    </div>
  );
}

/** Phones: the invite above today's question until it is answered; then it moves into the waiting message. */
function PhoneInvite({ code, primary }: { code: string; primary: boolean }) {
  return (
    <section className="panel p-5 flex flex-col gap-3 anim-rise lg:hidden" aria-labelledby="invite">
      <InviteHeading id="invite" />
      <InviteLink code={code} primary={primary} />
    </section>
  );
}

function InviteHeading({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="text-heading display">
        Send your partner the link
      </h2>
      <p className="text-secondary">They type their first name and they are in. No app, no account.</p>
    </div>
  );
}

/** The partner is in before you: say so, sealed, so answering is the way to see theirs. */
function PartnerAnswered({ partnerName }: { partnerName: string }) {
  return (
    <div className="px-5 pt-4 pb-1 anim-rise">
      <p className="bubble bubble-them flex items-center gap-3">
        <Avatar name={partnerName} who="them" size="sm" />
        <span className="flex-1 min-w-0">
          <span className="font-semibold">{partnerName} has answered.</span> Answer yours to see theirs.
        </span>
        <Lock className="size-4 shrink-0 text-them" aria-hidden="true" />
      </p>
    </div>
  );
}

/** Phones: the streak and, once there are enough to mean something, the guesses. Wide screens show these in the side panel. */
function Chips({ home, partnerName }: { home: HomeView; partnerName: string }) {
  const guesses = home.guesses.mine;
  const showGuesses = guesses.total >= MIN_GUESSES_SHOWN;
  if (home.streak === 0 && !showGuesses) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 lg:hidden">
      {home.streak > 0 ? (
        <span className="chip bg-tint-butter text-foreground anim-pop">
          <Flame className="size-3.5 text-accent fill-accent anim-beat" aria-hidden="true" />
          <span>
            <span className="num">{home.streak}</span> {home.streak === 1 ? 'day' : 'days'} in a row
          </span>
        </span>
      ) : null}
      {showGuesses ? (
        <span className="chip bg-tint-lilac text-foreground anim-pop" style={{ animationDelay: '120ms' }}>
          <Target className="size-3.5 text-them" aria-hidden="true" />
          <span>
            Guessed {partnerName} right <span className="num">{guesses.right}</span> of <span className="num">{guesses.total}</span>
          </span>
        </span>
      ) : null}
    </div>
  );
}

/** Wide screens: the two of you at a glance, beside today's question. */
function UsSummary({ home, partnerName }: { home: HomeView; partnerName: string }) {
  const rows: { icon: typeof Flame; label: string; value: string }[] = [
    { icon: Flame, label: 'Days in a row', value: String(home.streak) },
    { icon: MessageCircleHeart, label: 'Answered together', value: String(home.together) },
    { icon: Target, label: `You guessed ${partnerName}`, value: `${home.guesses.mine.right} of ${home.guesses.mine.total}` },
    { icon: Target, label: `${partnerName} guessed you`, value: `${home.guesses.theirs.right} of ${home.guesses.theirs.total}` },
  ];
  return (
    <section className="panel divide-rows" aria-labelledby="us">
      <div className="p-5 flex items-center gap-3">
        <CouplePair you={home.me.name} them={partnerName} beating />
        <h2 id="us" className="text-heading display truncate">
          {home.me.name} <em>&amp;</em> {partnerName}
        </h2>
      </div>
      <dl className="p-5 flex flex-col gap-3">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3">
            <Icon className="size-4 shrink-0 text-muted" aria-hidden="true" />
            <dt className="flex-1 min-w-0 truncate text-secondary">{label}</dt>
            <dd className="font-semibold num">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="p-5 flex flex-col gap-3">
        <p className="text-caption text-muted">
          Questions from <span className="font-semibold text-secondary">{home.pack.title}</span>.{' '}
          <Link href="/us/packs" className="link">
            Change
          </Link>
        </p>
        <Link href="/us/this-or-that" className="btn btn-outline">
          <ArrowLeftRight className="size-4" aria-hidden="true" /> Play This or that
        </Link>
      </div>
    </section>
  );
}

/** Your answer sealed in an envelope, a tick by you and three dots by them. Before they join, the invite is the next step. */
function Waiting({
  myName,
  partnerName,
  hasPartner,
  invite,
  nudgeKey,
}: {
  myName: string;
  partnerName: string;
  hasPartner: boolean;
  invite: string | null;
  nudgeKey: string | null;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-4">
      <SealedNote className="w-36" />
      <div className="flex flex-col gap-1">
        <p className="text-heading display">{hasPartner ? `Locked in. Waiting for ${partnerName}.` : 'Locked in. Now send them the link.'}</p>
        <p className="text-secondary">
          {hasPartner
            ? `You both see the answers the moment ${partnerName} answers.`
            : 'Your answer opens once your partner joins and answers too.'}
        </p>
      </div>
      <ul className="flex items-center gap-6" aria-label="Who has answered">
        <li className="flex items-center gap-2 text-caption font-semibold">
          <Avatar name={myName} who="you" size="sm" />
          <Check className="size-4 text-match" aria-hidden="true" />
          <span className="sr-only">You have answered</span>
        </li>
        <li className="flex items-center gap-2 text-caption font-semibold">
          {hasPartner ? <Avatar name={partnerName} who="them" size="sm" /> : <EmptySeat size="sm" />}
          <span className="flex gap-1" aria-hidden="true">
            {[0, 160, 320].map((delay) => (
              <span key={delay} className="size-1.5 rounded-full bg-them anim-bob" style={{ animationDelay: `${delay}ms` }} />
            ))}
          </span>
          <span className="sr-only">{partnerName} has not answered yet</span>
        </li>
      </ul>
      {invite ? (
        <div className="w-full text-left lg:hidden">
          <InviteLink code={invite} />
        </div>
      ) : null}
      {hasPartner ? <ShareLink path="/us" text={`Your turn on ${APP_NAME}: I answered today's question.`} label={`Nudge ${partnerName}`} link="nudge" /> : null}
      {hasPartner && nudgeKey ? <NudgeOffer publicKey={nudgeKey} partnerName={partnerName} placement="today" /> : null}
    </div>
  );
}

/** After a reveal: one next step, with sharing beside it. */
function NextUp({ home, busy, onOpen, share }: { home: HomeView; busy: boolean; onOpen: () => void; share: ReactNode }) {
  switch (home.next.kind) {
    case 'open':
      return (
        <div className="p-5 flex flex-col gap-3">
          <p className="text-secondary">Your first day comes with a few extra questions.</p>
          <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2">
            {share}
            <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={onOpen}>
              <Heart className="size-4" aria-hidden="true" /> Next question
            </button>
          </div>
        </div>
      );
    case 'tomorrow':
      return (
        <div className="p-5 flex flex-col gap-3">
          <p className="text-secondary">
            Next question in <span className="num font-semibold text-foreground">{hoursFrom(home.next.inMs)}</span>. Can&apos;t wait?
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2">
            {share}
            <Link href="/us/this-or-that" className="btn btn-primary btn-block">
              <ArrowLeftRight className="size-4" aria-hidden="true" /> Play This or that
            </Link>
          </div>
        </div>
      );
    case 'all_answered':
      return (
        <div className="p-5 flex flex-col gap-3">
          <p className="text-secondary">That was the last one in every pack. New questions are on the way.</p>
          {share}
        </div>
      );
    case 'waiting_on_answers':
      return null;
  }
}
