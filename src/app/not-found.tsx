import Link from 'next/link';
import { TrackView } from '@/components/analytics/TrackView';
import { SealedNote } from '@/components/art/SealedNote';
import { PublicHeader } from '@/components/PublicHeader';

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main className="flex-1 w-full max-w-[480px] mx-auto px-4 sm:px-6 py-12 flex flex-col items-center text-center gap-4">
        <SealedNote className="w-36" />
        <h1 className="text-display display">Nothing here.</h1>
        <p className="text-secondary">The link may be old, or the game it belonged to was ended.</p>
        <div className="w-full flex flex-col sm:flex-row sm:justify-center gap-2">
          <Link href="/" className="btn btn-primary btn-block sm:self-center">
            Go to the start
          </Link>
          <Link href="/questions" className="btn btn-outline btn-block sm:self-center">
            Browse question lists
          </Link>
        </div>
      </main>
      <TrackView id="not_found" event="dead_end_reached" properties={{ kind: 'not_found' }} />
    </>
  );
}
