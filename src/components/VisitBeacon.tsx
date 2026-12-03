'use client';

import { useEffect } from 'react';
import type { LandingPage } from '@/lib/analytics/landing-pages';

/** Once per page load: moving between our own pages keeps the first page's referrer, which is not a new arrival. */
let reported = false;

/**
 * Tells the server how this visitor arrived on a public page (a tagged link
 * or another site), so the channel can be credited (`POST /api/visits`). Sends
 * nothing for a visit typed in or from our own pages. A beacon rather than
 * the page's render reading headers, so the question lists stay static.
 */
export function VisitBeacon({ landing, pack, page }: { landing: LandingPage; pack?: string; page?: string }) {
  useEffect(() => {
    if (reported) return;
    reported = true;
    const { origin, search } = window.location;
    const referrer = document.referrer;
    const fromElsewhere = referrer !== '' && referrer !== origin && !referrer.startsWith(`${origin}/`);
    if (!fromElsewhere && !new URLSearchParams(search).has('utm_source')) return;
    fetch('/api/visits', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ landing, ...(pack ? { pack } : {}), ...(page ? { page } : {}), search, referrer }),
      keepalive: true,
    }).catch(() => undefined);
  }, [landing, pack, page]);
  return null;
}
