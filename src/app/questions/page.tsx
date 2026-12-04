import { ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { TINT_BG, packTheme, setTheme } from '@/components/art/themes';
import { VisitBeacon } from '@/components/VisitBeacon';
import { QUESTION_PAGES, listedQuestions, questionPageName, type QuestionPage } from '@/lib/seo/question-pages';

export const metadata: Metadata = {
  title: 'Question lists for couples, friends and siblings',
  description: 'Free lists of questions for couples: deep, flirty, funny, long distance, first dates, would you rather and this or that. Plus friends and siblings.',
  alternates: { canonical: '/questions' },
};

function pageTheme(page: QuestionPage) {
  return page.source.kind === 'packs' ? packTheme(page.source.packs[0]) : setTheme('date-night');
}

export default function QuestionListsPage() {
  return (
    <div className="flex flex-col gap-6">
      <VisitBeacon landing="questions" />
      <div className="flex flex-col gap-1">
        <h1 className="text-display display">
          Questions for <em>every mood.</em>
        </h1>
        <p className="text-secondary">Read a list out loud, or play it on one phone. Free, nothing to sign up for.</p>
      </div>
      <ul className="panel divide-rows overflow-hidden">
        {QUESTION_PAGES.map((page) => {
          const theme = pageTheme(page);
          const Icon = theme.icon;
          return (
            <li key={page.slug}>
              <Link href={`/questions/${page.slug}`} className="list-row">
                <span className={`${TINT_BG[theme.tint]} size-11 rounded-full grid place-items-center shrink-0`} aria-hidden="true">
                  <Icon className="size-5" />
                </span>
                <span className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span>{questionPageName(page)}</span>
                  <span className="text-body text-secondary font-normal">
                    <span className="num">{listedQuestions(page).length}</span> questions. {page.intro}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 mt-0.5 text-subtle" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
