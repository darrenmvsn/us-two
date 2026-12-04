import Link from 'next/link';
import { Wordmark } from '@/components/Wordmark';

/**
 * The header of every public page: the wordmark, the two free places to read
 * (from 640 px) and one way in. A phone already in a game is sent back to it.
 */
export function PublicHeader({ inGame = false, cta = true }: { inGame?: boolean; cta?: boolean }) {
  return (
    <header className="pt-[env(safe-area-inset-top)]">
      <div className="max-w-[1080px] w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Wordmark href={inGame ? '/us' : '/'} />
        <nav aria-label="Site" className="flex items-center gap-1">
          <Link href="/questions" className="btn btn-ghost btn-sm hidden sm:inline-flex">
            Question lists
          </Link>
          <Link href="/together" className="btn btn-ghost btn-sm hidden sm:inline-flex">
            Play on one phone
          </Link>
          {cta ? (
            <Link href={inGame ? '/us' : '/#start-form'} className="btn btn-outline btn-sm ml-1">
              {inGame ? 'Our game' : 'Start ours'}
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
