'use client';

import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { browserTimeZone, callApi } from '@/lib/client/api';

/**
 * The first name and one button: starts a game, or joins one when given an
 * invite code. Either way the phone lands on today's question.
 */
export function NameForm({ inviteCode, cta }: { inviteCode?: string; cta: string }) {
  const router = useRouter();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // The button is never greyed out before anyone has typed: an empty press says what is missing.
    if (!name.trim()) {
      setError('Type your first name first.');
      field.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const result = inviteCode
      ? await callApi('/api/couples/join', { method: 'POST', body: { name, inviteCode } })
      : await callApi('/api/couples', { method: 'POST', body: { name, timeZone: browserTimeZone() } });
    if (result.ok || result.error === 'own_invite') {
      router.push('/us');
      router.refresh();
      return;
    }
    setBusy(false);
    setError(result.message);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 w-full max-w-[420px]">
      <label htmlFor={`${id}-name`} className="eyebrow">
        Your first name
      </label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={field}
          id={`${id}-name`}
          className="input"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Alex"
          autoComplete="given-name"
          maxLength={24}
          enterKeyHint="go"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button type="submit" className="btn btn-primary btn-block shrink-0" disabled={busy}>
          {busy ? 'One moment…' : cta}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-caption text-accent-text">
          {error}
        </p>
      ) : null}
    </form>
  );
}
