#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing, Yandex, Seznam and others; Bing feeds
 * ChatGPT search) about every page in the live sitemap.
 *
 *   INDEXNOW_KEY=<key> node scripts/indexnow.mjs [--site https://…] [--key <key>] [--dry-run]
 *
 * The key must already be served at <site>/<key>.txt (INDEXNOW_KEY on the
 * host). --dry-run prints the URLs it would send and sends nothing. Prints
 * IndexNow's answer: 200 or 202 is accepted, 403 means the key file was not
 * found, 422 means a URL is not on the site. Protocol: https://www.indexnow.org/documentation
 */
import { argv, env, exit } from 'node:process';

const DEFAULT_SITE = 'https://us-two-silk.vercel.app';
// Vercel's bot check refuses a plain client from a cloud address; a browser's user agent passes.
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

function option(name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
}

const site = new URL(option('site') ?? env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE).origin;
const key = option('key') ?? env.INDEXNOW_KEY;
const dryRun = argv.includes('--dry-run');

if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error('indexnow: give the key with --key or INDEXNOW_KEY (8 to 128 letters, digits or dashes).');
  exit(1);
}

const keyFile = await fetch(`${site}/${key}.txt`, { headers: { 'user-agent': USER_AGENT } });
if (!keyFile.ok || (await keyFile.text()).trim() !== key) {
  console.error(`indexnow: ${site}/${key}.txt does not hold the key (answered ${keyFile.status}); set INDEXNOW_KEY on the host and deploy first.`);
  if (!dryRun) exit(1);
}

const sitemapUrl = `${site}/sitemap.xml`;
const sitemap = await fetch(sitemapUrl, { headers: { 'user-agent': USER_AGENT } });
if (!sitemap.ok) {
  console.error(`indexnow: ${sitemapUrl} answered ${sitemap.status}`);
  exit(1);
}
const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((url) => new URL(url).origin === site);
if (urls.length === 0) {
  console.error(`indexnow: no URLs on ${site} in ${sitemapUrl}`);
  exit(1);
}

const body = { host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls };
if (dryRun) {
  console.log(`indexnow: dry run, would send ${urls.length} URLs for ${body.host}:`);
  for (const url of urls) console.log(`  ${url}`);
  exit(0);
}

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8', 'user-agent': USER_AGENT },
  body: JSON.stringify(body),
});
console.log(`indexnow: sent ${urls.length} URLs, answer ${response.status} ${response.statusText}`);
const text = await response.text();
if (text) console.log(text);
exit(response.ok ? 0 : 1);
