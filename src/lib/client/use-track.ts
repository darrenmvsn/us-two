'use client';

import { useEffect } from 'react';
import type { BrowserEventName, BrowserEventProperties } from '@/lib/analytics/browser-events';
import { track } from './analytics';

/** What has been reported this page load, so a re-render or React's dev double effect never sends a view twice. */
const reported = new Set<string>();

/**
 * Report `event` once per page load for each `key` (a round id, a card): a
 * view, not a click. `null` reports nothing yet.
 */
export function useTrackOnce<E extends BrowserEventName>(key: string | null, event: E, properties: BrowserEventProperties<E>): void {
  const payload = JSON.stringify(properties);
  useEffect(() => {
    if (key === null) return;
    const id = `${event}:${key}`;
    if (reported.has(id)) return;
    reported.add(id);
    track(event, JSON.parse(payload) as BrowserEventProperties<E>);
  }, [key, event, payload]);
}
