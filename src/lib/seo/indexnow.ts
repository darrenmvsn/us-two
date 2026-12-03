/**
 * IndexNow (indexnow.org, an open protocol Bing, Yandex, Seznam and others
 * read): we tell search engines a page changed, and prove the site is ours by
 * serving the key at `/<key>.txt`. The key is `INDEXNOW_KEY`; unset, there is
 * no key file and nothing to submit (`scripts/indexnow.mjs` sends the URLs).
 */
export const INDEXNOW_KEY_FORMAT = /^[A-Za-z0-9-]{8,128}$/;

/** The configured key, or null when it is unset or not one IndexNow accepts. */
export function indexNowKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = env.INDEXNOW_KEY?.trim();
  return key && INDEXNOW_KEY_FORMAT.test(key) ? key : null;
}

/** The key file's body for a requested name, or null (a 404) for any other name. */
export function indexNowKeyFile(requested: string, env: Record<string, string | undefined> = process.env): string | null {
  const key = indexNowKey(env);
  return key !== null && requested === key ? key : null;
}
