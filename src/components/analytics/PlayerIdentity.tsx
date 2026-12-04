'use client';

import { useEffect } from 'react';
import { identifyPlayer } from '@/lib/client/analytics';

/**
 * In every in-game page: this browser is this player, in this couple. The
 * server's events use the same player id, so a player's journey is one
 * PostHog person. Draws nothing.
 */
export function PlayerIdentity({ playerId, coupleId, seat, hasPartner }: { playerId: string; coupleId: string; seat: 0 | 1; hasPartner: boolean }) {
  useEffect(() => {
    identifyPlayer({ playerId, coupleId, seat, hasPartner });
  }, [playerId, coupleId, seat, hasPartner]);
  return null;
}
