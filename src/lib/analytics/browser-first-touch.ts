/**
 * The first touch a browser registers once (analytics standard rule 7): the
 * tagged link or site that first brought it, and the page it landed on. Kept
 * as posthog-js super properties for every later event and set once on the
 * person when the browser starts playing. Pure; no imports.
 */
export interface FirstTouchProperties {
  first_utm_source: string;
  first_utm_medium: string;
  first_utm_campaign: string;
  first_utm_content: string;
  first_referrer: string;
  first_referring_domain: string;
  first_landing_path: string;
}

const UTM = ['source', 'medium', 'campaign', 'content'] as const;
/** PostHog's own word for "no referrer", as in `$initial_referrer`. */
const DIRECT = '$direct';
const MAX = 200;

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function firstTouchOf(location: Pick<Location, 'search' | 'pathname'>, referrer: string): Partial<FirstTouchProperties> {
  const params = new URLSearchParams(location.search);
  const touch: Partial<FirstTouchProperties> = {};
  for (const tag of UTM) {
    const value = params.get(`utm_${tag}`)?.trim();
    if (value) touch[`first_utm_${tag}`] = value.slice(0, MAX);
  }
  const host = referrer ? hostOf(referrer) : null;
  touch.first_referrer = host ? referrer.slice(0, MAX) : DIRECT;
  touch.first_referring_domain = host ?? DIRECT;
  touch.first_landing_path = location.pathname.slice(0, MAX);
  return touch;
}
