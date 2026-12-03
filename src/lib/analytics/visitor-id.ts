import { createHash, randomBytes } from 'node:crypto';
import { clientKeyFromHeaders } from '@/lib/http/rate-limit';

/**
 * An anonymous visitor id for one UTC day, without cookies or storage: a hash
 * of the client's address and user agent with a random salt that lives only
 * in this process's memory and is replaced each day (the scheme Plausible
 * publishes; ported from Moatlab's `visitor-id.ts`). The address never leaves
 * the server, and yesterday's ids cannot be linked to today's, or recomputed
 * after the salt is gone. Each serverless instance has its own salt, so a
 * visitor may count once per instance: close enough for channel counts.
 */
let salt: { day: string; value: Buffer } | null = null;

function saltFor(day: string): Buffer {
  if (salt?.day !== day) salt = { day, value: randomBytes(32) };
  return salt.value;
}

export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function visitorId(clientKey: string, userAgent: string | null, now: Date = new Date()): string {
  const day = utcDay(now);
  const digest = createHash('sha256')
    .update(saltFor(day))
    .update(`${day}\n${clientKey}\n${userAgent ?? ''}`, 'utf8')
    .digest('hex');
  return `v_${digest.slice(0, 32)}`;
}

/** The visitor id for a request's headers. */
export function visitorFromHeaders(headers: Pick<Headers, 'get'>, now: Date = new Date()): string {
  return visitorId(clientKeyFromHeaders(headers), headers.get('user-agent'), now);
}
