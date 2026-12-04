import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { Wordmark } from '@/components/Wordmark';
import { APP_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1080px] w-full mx-auto px-4 sm:px-6 h-16 flex items-center">
        <Wordmark />
        </div>
      </header>
      <main className="flex-1 w-full max-w-[680px] mx-auto px-4 sm:px-6 py-10 flex flex-col gap-4 text-secondary">
        <h1 className="text-display display text-foreground">Privacy</h1>
        <p>
          {APP_NAME} has no accounts. When you start or join a game we keep the first name you type, your answers and
          the time zone of the phone that started the game. We never ask for an email address or a phone number.
        </p>
        <p>
          Your phone is remembered by a cookie that only this site can read. Lose it (a new phone, cleared browser data)
          and you can still get back in: either of you can make a one-time link in Settings that signs a new phone in.
          Settings lists every phone signed in as you, and can sign the others out.
        </p>
        <p>
          If you turn on nudges, your browser&apos;s push service (Apple, Google or Mozilla) delivers them to your phone. A
          nudge names your partner, never an answer.
        </p>
        <p>
          Playing a pack together on one phone sends us only which pack and card you are on, never what you say. Your
          phone remembers which card you reached in each pack.
        </p>
        <p>
          Your partner sees your answer only after they have answered the same question.
        </p>
        <p>
          We use PostHog to see how the app is used, to make it better: pages opened, taps, errors, and recordings of
          visits. A recording shows your screens as you played them, including answers once they are revealed to you
          both, so it never shows an answer early. What you type into a box is hidden while you type it. A random id
          in a cookie ties one phone&apos;s visits together, and once you play, your visits are linked to your place in the game (never your name). When you
          arrive from a search engine, an app or a tagged link, we count which one it was, and a cookie keeps just its
          name (like &ldquo;google&rdquo;) for 30 days so we know which ones bring couples.
        </p>
        <p>
          Either of you can end the game in Settings. That deletes the game, both names and every answer straight away,
          for both of you.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
