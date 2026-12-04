'use client';

import { Check, Copy } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';
import { APP_NAME } from '@/lib/brand';
import { ShareLink } from './ShareLink';

const noSubscribe = () => () => {};
const WIDE = '(min-width: 768px)';
const subscribeWide = (change: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
};

/** Only wide screens draw the QR, so the encoder is not in the phone's first load. */
const QrCode = dynamic(() => import('./QrCode').then((m) => m.QrCode), {
  loading: () => <div className="w-28 h-28 rounded-control skeleton shrink-0" aria-hidden="true" />,
});

/**
 * The partner invite: the share sheet (or a copy) as the main action, the
 * link itself in plain sight with its own copy button, and on wide screens a
 * QR code for a partner sitting beside you.
 */
export function InviteLink({ code, primary = true, qr = false }: { code: string; primary?: boolean; qr?: boolean }) {
  const path = `/join/${code}`;
  // The origin is only known in the browser; the server draws the path alone.
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => null);
  const url = origin ? `${origin}${path}` : null;
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard refused: the link is on screen to select by hand.
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      <ShareLink path={path} text={`Play ${APP_NAME} with me: one question a day for the two of us.`} label="Send the link" link="invite" primary={primary} />
      <div className="bubble py-2 pr-2 flex items-center gap-2 min-w-0">
        <span className="flex-1 min-w-0 truncate text-caption text-secondary select-all" title={url ?? path}>
          {(url ?? path).replace(/^https?:\/\//, '')}
        </span>
        <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={copy} disabled={!url}>
          {copied ? <Check className="size-4 text-match" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {qr && wide && url ? (
        <div className="flex items-center gap-4 pt-1">
          <QrCode value={url} className="w-28 h-28 shrink-0" />
          <p className="text-caption text-muted">Sitting together? They can scan this with their phone camera.</p>
        </div>
      ) : null}
    </div>
  );
}
