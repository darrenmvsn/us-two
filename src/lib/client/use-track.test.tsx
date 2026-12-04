// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('./analytics', () => ({ track: (...args: unknown[]) => track(...args) }));

const { useTrackOnce } = await import('./use-track');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const view = { kind: 'pick', pack: 'everyday', round_number: 1 } as const;

function Viewed({ roundId, roundNumber = 1 }: { roundId: string | null; roundNumber?: number }) {
  useTrackOnce(roundId, 'question_viewed', { ...view, round_number: roundNumber });
  return null;
}

describe('useTrackOnce', () => {
  it('reports a view once per key per page load, and nothing while the key is null', () => {
    const root = createRoot(document.createElement('div'));
    act(() => root.render(<Viewed roundId={null} />));
    expect(track).not.toHaveBeenCalled();

    act(() => root.render(<Viewed roundId="round_1" />));
    act(() => root.render(<Viewed roundId="round_1" />));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('question_viewed', view);

    // Mounted again later in the same page load (a client navigation back): still once.
    act(() => root.unmount());
    const again = createRoot(document.createElement('div'));
    act(() => again.render(<Viewed roundId="round_1" />));
    expect(track).toHaveBeenCalledTimes(1);

    act(() => again.render(<Viewed roundId="round_2" roundNumber={2} />));
    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenLastCalledWith('question_viewed', { ...view, round_number: 2 });
    act(() => again.unmount());
  });
});
