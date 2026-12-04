import { SiteFooter } from '@/components/SiteFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { holdsPlayerCookie } from '@/lib/server/player-cookie';

/** Together mode is open to anyone: no game, no cookie. A phone already in a game keeps its way home. */
export default async function TogetherLayout({ children }: { children: React.ReactNode }) {
  const inGame = await holdsPlayerCookie();
  return (
    <>
      <PublicHeader inGame={inGame} />
      <main className="flex-1 w-full max-w-[640px] mx-auto px-4 sm:px-6 pt-2 pb-12 overflow-x-clip">{children}</main>
      <SiteFooter />
    </>
  );
}
