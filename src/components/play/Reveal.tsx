import { Check, Heart } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Avatar } from '@/components/art/Avatar';
import type { RoundView } from '@/lib/couple/views';

/** In a reveal the viewer is "You", in both bubbles ("Sam picked You"). */
const asYou = (label: string) => (label === 'Me' ? 'You' : label);

/**
 * Both answers as a little conversation once both are in: yours on the left
 * in rose, theirs on the right in violet. `animate` flips them in one after
 * the other, for the moment of the reveal; the past list draws them still.
 */
export function Reveal({ round, myName, partnerName, animate = false }: { round: RoundView; myName: string; partnerName: string; animate?: boolean }) {
  const { mine, theirs } = round;
  if (!mine || !theirs) return null;
  const motion = (delay: number) => (animate ? { className: 'anim-flip', style: { '--delay': `${delay}ms` } as CSSProperties } : { className: '', style: undefined });
  const first = motion(0);
  const second = motion(380);
  return (
    <div className="flex flex-col gap-3">
      {round.matched !== null ? <Verdict matched={round.matched} animate={animate} /> : null}
      <div className={`flex items-end gap-2 pr-8 sm:pr-16 ${first.className}`} style={first.style}>
        <Avatar name={myName} who="you" />
        <Bubble side="you" answer={mine} partnerName={partnerName} />
      </div>
      <div className={`flex items-end justify-end gap-2 pl-8 sm:pl-16 ${second.className}`} style={second.style}>
        <Bubble side="them" answer={theirs} partnerName={partnerName} />
        <Avatar name={partnerName} who="them" />
      </div>
    </div>
  );
}

/** The result first: a pick round opens on whether you matched; a different answer is plain, never a failure. */
function Verdict({ matched, animate }: { matched: boolean; animate: boolean }) {
  // Stamped once both answers have flipped in, so it never spoils them.
  const style = animate ? ({ '--delay': '820ms' } as CSSProperties) : undefined;
  return matched ? (
    <p className={`self-start chip chip-match h-9 px-4 text-caption ${animate ? 'anim-pop' : ''}`} style={style}>
      <Heart className="size-4 fill-current" aria-hidden="true" /> Same answer
    </p>
  ) : (
    <p className={`self-start chip bg-surface-raised text-secondary h-9 px-4 text-caption ${animate ? 'anim-pop' : ''}`} style={style}>
      Different answers
    </p>
  );
}

function Bubble({ side, answer, partnerName }: { side: 'you' | 'them'; answer: NonNullable<RoundView['mine']>; partnerName: string }) {
  const tone = side === 'you' ? 'bubble-you' : 'bubble-them';
  const who = side === 'you' ? 'You' : partnerName;
  if (answer.kind === 'open') {
    return (
      <div className={`bubble ${tone} flex flex-col gap-1 min-w-0`}>
        <p className="eyebrow">{who}</p>
        <p className="text-lead whitespace-pre-wrap break-words">{answer.text}</p>
      </div>
    );
  }
  // Who guessed whom, in plain words: "You guessed Sam right" / "Sam thought you'd pick Brunch".
  const guessed = side === 'you' ? partnerName : 'you';
  return (
    <div className={`bubble ${tone} flex flex-col gap-1 min-w-0`}>
      <p className="eyebrow">{side === 'you' ? 'You picked' : `${partnerName} picked`}</p>
      <p className="text-heading font-semibold">{asYou(answer.choice)}</p>
      {answer.guessedRight ? (
        <p className="text-caption text-match-text inline-flex items-center gap-1 font-semibold">
          <Check className="size-4" aria-hidden="true" /> {who} guessed {guessed} right
        </p>
      ) : (
        <p className="text-caption text-muted">
          {who} thought {guessed === 'you' ? "you'd" : `${guessed} would`} pick {asYou(answer.guess)}
        </p>
      )}
    </div>
  );
}
