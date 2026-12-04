'use client';

import type { BrowserEventName, BrowserEventProperties } from '@/lib/analytics/browser-events';
import { useTrackOnce } from '@/lib/client/use-track';

/** For a server-rendered page: report that it was seen (an invite opened, a dead end). Draws nothing. */
export function TrackView<E extends BrowserEventName>({ id, event, properties }: { id: string; event: E; properties: BrowserEventProperties<E> }) {
  useTrackOnce(id, event, properties);
  return null;
}
