# Us Two

One question a day for couples. Each of you answers on your own phone, guesses
what the other picked, and sees both answers once you have both answered. Plus
**This or that, couple edition**: ten quick picks on a theme, then how many
you matched. No app to download and no account: one partner starts, sends a
link, the other joins.

Part of the Viralab project (`AGENTS.md`). Next.js 16, React 19, Prisma on
Postgres 16, Tailwind 4. Runs at $0: no model or paid API calls.

**Play it: [us-two-silk.vercel.app](https://us-two-silk.vercel.app)**

## Question lists

Every pack is also a free public list ([all lists](https://us-two-silk.vercel.app/questions)):

- [Questions for couples](https://us-two-silk.vercel.app/questions/questions-for-couples)
- [Deep questions to ask your partner](https://us-two-silk.vercel.app/questions/deep-questions-to-ask-your-partner)
- [Questions to ask your boyfriend](https://us-two-silk.vercel.app/questions/questions-to-ask-your-boyfriend)
- [Questions to ask your girlfriend](https://us-two-silk.vercel.app/questions/questions-to-ask-your-girlfriend)
- [Would you rather questions for couples](https://us-two-silk.vercel.app/questions/would-you-rather-questions-for-couples)
- [This or that questions for couples](https://us-two-silk.vercel.app/questions/this-or-that-questions-for-couples)
- [Long distance relationship questions](https://us-two-silk.vercel.app/questions/long-distance-relationship-questions)
- [First date questions](https://us-two-silk.vercel.app/questions/first-date-questions)
- [Flirty questions for couples](https://us-two-silk.vercel.app/questions/flirty-questions-for-couples)
- [Late night questions](https://us-two-silk.vercel.app/questions/late-night-questions)
- [Questions about the future](https://us-two-silk.vercel.app/questions/questions-about-the-future-for-couples)
- [Money questions for couples](https://us-two-silk.vercel.app/questions/money-questions-for-couples)
- [Date night questions](https://us-two-silk.vercel.app/questions/date-night-questions)
- [Fun questions to ask your partner](https://us-two-silk.vercel.app/questions/fun-questions-to-ask-your-partner)
- [Relationship questions](https://us-two-silk.vercel.app/questions/relationship-questions)
- [Questions for best friends](https://us-two-silk.vercel.app/questions/questions-for-best-friends)
- [Questions for siblings](https://us-two-silk.vercel.app/questions/questions-for-siblings)

## More from the same maker

- [Tickr](https://moatlab-eight.vercel.app): free stock analysis with a DCF calculator you can edit
- [DesignLoop](https://designloop-olive.vercel.app): system design interview practice on a whiteboard, with breakdowns of classic problems
- [Viralab](https://140-238-194-43.sslip.io): short-form reels for solo founders, made from your website

## Run it

```bash
npm install                      # .npmrc sets legacy-peer-deps
echo 'DATABASE_URL="postgresql://ustwo:ustwo@localhost:5432/ustwo"' > .env
npx prisma migrate deploy
npm run dev                      # http://localhost:3000
```

Play both sides with two browsers (or a normal and a private window).

## Check it

```bash
npm run typecheck && npm run lint
npm test                                             # unit and route tests
TEST_DATABASE_URL=postgresql://ustwo:ustwo@localhost:5432/ustwo npm test   # plus Postgres tests
npm run build
```

## Where things are

| Path | What |
|---|---|
| `src/lib/questions/` | The question bank, packs and the "Me / partner" perspective |
| `src/lib/this-or-that/` | This or that sets, scoring and the game between two phones |
| `src/lib/couple/` | Starting, joining, rounds, the schedule, streaks, what each player may see, and extra phones (`devices.ts`) |
| `src/lib/nudges/` | Web push nudges ("Sam answered, your turn"), off until `VAPID_*` is set; the service worker is `public/sw.js` |
| `src/lib/share-card/` | Story-sized share cards drawn with `next/og`; fonts in `assets/fonts` |
| `src/lib/seo/` | The public question lists at `/questions/<slug>` (slugs are permanent), the site URL and the search engines' verification tokens |
| `src/lib/analytics/` | Server-side PostHog events (`event-catalog.ts`); `visit-source.ts` credits a visit to a tagged link or the site it came from |
| `src/app/api/` | Thin route handlers (`docs/architecture/api-routes.md`) |
| `src/app/us/` | The in-game screens |
| `deploy/oracle/` | The kit for the shared Oracle VM |

## Database connections

`src/lib/prisma.ts` keeps one Prisma client per process, and so one pool.
Its size is the `connection_limit` on `DATABASE_URL`:

- **Oracle VM** (one long-lived container): `connection_limit=5`, set in
  `deploy/oracle/docker-compose.yml`. The VM's Postgres is shared with the
  other apps, so keep it small.
- **Serverless (Vercel or similar)**: every warm function instance holds its
  own pool, so use `connection_limit=1` and point `DATABASE_URL` at a pooler
  (PgBouncer, Neon's or Supabase's pooled host) with `pgbouncer=true`; give
  `prisma migrate deploy` the direct, unpooled URL (`directUrl` in
  `prisma/schema.prisma` if you split them).

When the database is unreachable, pages show the error page and every API
route answers `503 { error: "unavailable" }` (`src/lib/server/unexpected-error.ts`);
Together mode keeps working, since it reads nothing from the database.

## Search and attribution

| Variable | What |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The live origin for the sitemap, canonical tags and share images; default `https://us-two-silk.vercel.app`. Read at build |
| `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` | Search Console and Bing Webmaster tokens, rendered as meta tags; unset renders none. Read at build, so redeploy after setting |

Public pages report how a visitor arrived with a small beacon
(`src/components/VisitBeacon.tsx` → `POST /api/visits`): `visit_attributed`,
and a 30-day `us2_from` cookie holding only the first channel's slug, which
`couple_started` carries as `first_touch_source`/`first_touch_medium`.

IndexNow: the key is the static file `public/cea4c9799785ad3b76aa359fa20db379.txt` (public by design). The weekly acquisition loop submits the sitemap with `/mnt/project-files/context/bin/indexnow.mjs --all`.
