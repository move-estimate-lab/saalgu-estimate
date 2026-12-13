import { useLayoutEffect, useState } from 'react';
import { visibleBounds } from '../../shell/controller/reading-position';
import { isChatArriving } from '../../navigation/controller/chat-position';
import { continueConversation } from '../return-to-question';

export function useConversationScroll() {
  const [label, setLabel] = useState('');
  const [travelling, setTravelling] = useState(false);
  useLayoutEffect(() => {
    // Keep the same action under the finger until the destination settles.
    if (travelling) return;
    // The live turn can be replaced without unmounting the history list.
    let frame: number;
    const measure = () => {
      const turn = document.querySelector<HTMLElement>('[data-chat-question], [data-chat-review]');
      if (!turn) return setLabel('');
      // Never flash the history action while the next answer is arriving.
      if (isChatArriving(turn)) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
        return;
      }
      const review = turn.hasAttribute('data-chat-review');
      const target = turn.querySelector(review ? '#reviewPrice' : '[data-chat-replies]') || turn;
      const rect = target.getBoundingClientRect();
      // A sliver of the question above the price bar is not an actionable answer.
      const below = rect.top + Math.min(rect.height, 44) > visibleBounds({ padded: false }).bottom;
      setLabel(below ? (review ? '견적서 보기' : '이어서 답하기') : '');
    };
    // Navigation sets the actual reading position immediately after mounting.
    frame = requestAnimationFrame(measure);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('scroll', measure);
    const bars = new ResizeObserver(measure);
    const dock = document.querySelector('.quote-dock');
    if (dock) bars.observe(dock);
    return () => {
      bars.disconnect();
      window.visualViewport?.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('scroll', measure);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [travelling]);

  function jump() {
    const turn = document.querySelector<HTMLElement>('[data-chat-question],[data-chat-review]');
    if (!turn || travelling) return;
    setTravelling(true);
    continueConversation(turn, () => setTravelling(false));
  }
  return { label, jump };
}
