import { SiteFooter } from '@/components/SiteFooter';
import { Wordmark } from '@/components/Wordmark';

/** The public question lists: static, no cookie read, so every page is built once and served from the edge. */
export default function QuestionsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1080px] w-full mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Wordmark />
        </div>
      </header>
      <main className="flex-1 w-full max-w-[640px] mx-auto px-4 sm:px-6 pt-2 pb-12">{children}</main>
      <SiteFooter />
    </>
  );
}
