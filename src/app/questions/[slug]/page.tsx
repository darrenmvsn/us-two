import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VisitBeacon } from '@/components/VisitBeacon';
import {
  QUESTION_PAGES,
  jsonLdScript,
  listedQuestions,
  playActions,
  questionPageBySlug,
  questionPageHeading,
  questionPageImage,
  questionPageJsonLd,
  questionPageName,
  type PlayAction,
} from '@/lib/seo/question-pages';
import { absoluteUrl } from '@/lib/seo/site';

/** Every page is built at deploy time; an unknown slug is a 404, never rendered on request. */
export const dynamicParams = false;

export function generateStaticParams() {
  return QUESTION_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps<'/questions/[slug]'>): Promise<Metadata> {
  const page = questionPageBySlug((await params).slug);
  if (!page) return {};
  const title = questionPageHeading(page);
  const path = `/questions/${page.slug}`;
  const image = questionPageImage(page);
  const images = image ? [{ url: image, width: 1080, height: 1350, alt: title }] : undefined;
  return {
    title,
    description: page.description,
    alternates: { canonical: path },
    openGraph: { type: 'article', title, description: page.description, url: path, images },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description: page.description, images: image ? [image] : undefined },
  };
}

function PlayButtons({ actions }: { actions: readonly PlayAction[] }) {
  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
      {actions.map((action, i) => (
        <Link key={action.href} href={action.href} className={`btn btn-block ${i === 0 ? 'btn-primary' : 'btn-outline'}`}>
          {action.label}
        </Link>
      ))}
    </div>
  );
}

export default async function QuestionListPage({ params }: PageProps<'/questions/[slug]'>) {
  const page = questionPageBySlug((await params).slug);
  if (!page) notFound();
  const questions = listedQuestions(page);
  const actions = playActions(page);
  const others = QUESTION_PAGES.filter((other) => other.slug !== page.slug);
  return (
    <article className="flex flex-col gap-6">
      <VisitBeacon landing="question_list" page={page.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(questionPageJsonLd(page, absoluteUrl(`/questions/${page.slug}`))) }} />
      <header className="flex flex-col gap-2">
        <Link href="/questions" className="eyebrow self-start min-h-11 inline-flex items-center">
          Question lists
        </Link>
        <h1 className="text-display display">{questionPageHeading(page)}</h1>
        <p className="text-lead text-secondary">{page.intro}</p>
      </header>
      <PlayButtons actions={actions} />
      <ol className="panel divide-rows">
        {questions.map((question, i) => (
          <li key={question.id} className="flex gap-3 px-5 py-4">
            <span className="num text-muted w-6 shrink-0 text-right">{i + 1}</span>
            <span className="flex flex-col gap-1 min-w-0">
              <span className="text-foreground">{question.text}</span>
              {question.options.length > 0 && <span className="text-caption text-muted">{question.options.join(' · ')}</span>}
            </span>
          </li>
        ))}
      </ol>
      <section aria-labelledby="play" className="flex flex-col gap-3">
        <h2 id="play" className="text-heading display">
          Better played than read
        </h2>
        <p className="text-secondary">
          {actions.length > 1
            ? "Pass one phone between you tonight, or get one question a day on your own phones. Answers open once you've both answered."
            : 'Pass one phone between you, read each card out loud and both answer.'}
        </p>
        <PlayButtons actions={actions} />
      </section>
      <nav aria-labelledby="more" className="flex flex-col gap-2">
        <h2 id="more" className="text-heading display">
          More question lists
        </h2>
        <ul className="flex flex-col">
          {others.map((other) => (
            <li key={other.slug}>
              <Link href={`/questions/${other.slug}`} className="link min-h-11 inline-flex items-center">
                {questionPageName(other)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  );
}
