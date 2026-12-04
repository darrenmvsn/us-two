'use client';

import { useEffect } from 'react';
import { track, trackException } from '@/lib/client/analytics';

/** A server error on any page: say so plainly and offer a retry that refetches. */
export default function ErrorPage({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    track('error_shown', { kind: 'page_error', message: error.message.slice(0, 200) });
    trackException(error);
  }, [error]);
  return (
    <main className="flex-1 w-full max-w-[680px] mx-auto px-4 sm:px-6 py-16 flex flex-col gap-4">
      <h1 className="text-display display">Something went wrong.</h1>
      <p className="text-secondary">Your answers are safe. Try again in a moment.</p>
      <button type="button" className="btn btn-primary btn-block" onClick={() => unstable_retry()}>
        Try again
      </button>
    </main>
  );
}
