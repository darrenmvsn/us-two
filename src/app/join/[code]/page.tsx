import { Lock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { TrackView } from '@/components/analytics/TrackView';
import { Avatar, EmptySeat } from '@/components/art/Avatar';
import { SealedNote } from '@/components/art/SealedNote';
import { NameForm } from '@/components/landing/NameForm';
import { PublicHeader } from '@/components/PublicHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { inviteInfo } from '@/lib/couple/game';
import { INVITE_CODE } from '@/lib/couple/player-token';
import { currentPlayer } from '@/lib/http/player-session';
import { prisma } from '@/lib/prisma';
import { APP_NAME } from '@/lib/brand';

export const metadata: Metadata = {
  title: 'You are invited',
  description: `Your partner wants to play ${APP_NAME}: one question a day for the two of you.`,
  // An invite is personal: keep it out of search results.
  robots: { index: false },
};

/**
 * The partner's first screen. It names who sent it, shows tonight's question
 * and, when the starter has answered, says so: an answer waiting for you is
 * the reason to type your name now. Never what they answered.
 */
export default async function JoinPage({ params }: PageProps<'/join/[code]'>) {
  const { code } = await params;
  const me = await currentPlayer();
  const info = INVITE_CODE.test(code) ? await inviteInfo(prisma, code) : ({ kind: 'not_found' } as const);
  if (me && me.couple.inviteCode === code) redirect('/us');

  return (
    <>
      <PublicHeader cta={false} />
      <main className="flex-1 w-full max-w-[1080px] mx-auto px-4 sm:px-6 py-6 lg:py-16">
        {info.kind === 'open' ? (
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="flex flex-col gap-5 anim-rise">
              {/* From the partner's side the starter is "them" (violet); the empty seat is theirs to take. */}
              <span className="inline-flex items-center" aria-hidden="true">
                <Avatar name={info.starterName} who="them" size="lg" />
                <span className="-ml-1.5">
                  <EmptySeat size="lg" />
                </span>
              </span>
              <h1 className="text-hero display">
                {info.starterName} wants to play <em>{APP_NAME}</em> with you.
              </h1>
              <p className="text-lead text-secondary">One question a day. You each answer on your own phone, then see both answers together.</p>
              {info.waiting ? <WaitingQuestion starterName={info.starterName} {...info.waiting} /> : null}
              {me ? (
                <p className="text-body text-secondary">
                  This phone is already playing with {me.couple.players.find((p) => p.id !== me.player.id)?.name ?? 'someone'}.{' '}
                  <Link href="/us/settings" className="link">
                    End that game
                  </Link>{' '}
                  first to join this one.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  <NameForm inviteCode={code} cta={info.waiting?.starterAnswered ? 'Join and answer' : 'Join'} />
                  <p className="text-caption text-muted">No app and no account. Just your first name.</p>
                </div>
              )}
            </div>
            <SealedNote className="hidden lg:block w-full max-w-[420px] justify-self-center" />
          </div>
        ) : (
          <div className="max-w-[480px] mx-auto flex flex-col items-center text-center gap-4 py-6">
            <SealedNote className="w-36" />
            <h1 className="text-display display">
              {info.kind === 'taken' ? 'Someone has already joined with this link.' : "This link doesn't work."}
            </h1>
            <p className="text-secondary">
              {info.kind === 'taken'
                ? 'Already playing on another phone? Open it, go to Settings and add this phone. Otherwise, start a game of your own.'
                : 'It may be mistyped, or the game it belonged to was ended. Ask your partner for a new link, or start a game of your own.'}
            </p>
            <Link href="/" className="btn btn-primary btn-block sm:self-center">
              Start your own game
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
      <TrackView id={code} event="invite_opened" properties={{ state: info.kind, in_game: Boolean(me) }} />
      {info.kind === 'open' && !me ? null : (
        <TrackView id={code} event="dead_end_reached" properties={{ kind: info.kind === 'open' ? 'invite_in_other_game' : info.kind === 'taken' ? 'invite_taken' : 'invite_not_found' }} />
      )}
    </>
  );
}

/** Tonight's question, with the starter's answer shown sealed when it is in. */
function WaitingQuestion({ starterName, prompt, starterAnswered }: { starterName: string; prompt: string; starterAnswered: boolean }) {
  return (
    <section className="panel divide-rows" aria-labelledby="tonight">
      <div className="p-4 flex flex-col gap-1">
        <p className="eyebrow">Tonight&apos;s question</p>
        <h2 id="tonight" className="text-heading display">
          {prompt}
        </h2>
      </div>
      <p className="p-4 flex items-center gap-3 text-body">
        <Avatar name={starterName} who="them" size="sm" />
        {starterAnswered ? (
          <span className="flex-1 min-w-0">
            <span className="font-semibold">{starterName} has answered.</span> <span className="text-secondary">It opens as soon as you answer too.</span>
          </span>
        ) : (
          <span className="flex-1 min-w-0 text-secondary">
            Neither of you has answered yet. Answers open once you both have.
          </span>
        )}
        {starterAnswered ? <Lock className="size-4 shrink-0 text-them" aria-hidden="true" /> : null}
      </p>
    </section>
  );
}
