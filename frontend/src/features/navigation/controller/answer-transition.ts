import { reduceMotion } from '../../shell/controller/reading-position';

// The previous prompt settles into the transcript, followed by the sent
// answer and the next prompt. The reply controls share a single fade so
// their hit targets never move independently of the conversation.
export function enterChatExchange({
  turn,
  reply,
  fromPanel,
}: {
  turn: HTMLElement;
  reply: HTMLElement;
  fromPanel: boolean;
}) {
  if (reduceMotion.matches || !turn.animate) return;
  const ease = 'cubic-bezier(0.2, 0.7, 0.25, 1)';
  const route = reply.closest('[data-chat-route]');
  if (!route && !fromPanel) {
    reply
      .querySelector('p')
      ?.animate({ transform: ['translateX(18px)', 'none'] }, { duration: 180, easing: ease });
  }
  const answer = route || reply.querySelector(':scope > div');
  answer?.animate(
    route || fromPanel ? { opacity: [0.38, 1] } : { opacity: [0.25, 1], transform: ['translateY(5px)', 'none'] },
    { duration: 146, easing: ease },
  );
  turn.animate(
    { opacity: [fromPanel ? 0.65 : 0.32, 1] },
    { duration: fromPanel ? 120 : 170, delay: fromPanel ? 0 : 32, fill: 'backwards', easing: ease },
  );
}

// One recent answer remains directly editable. The disclosure keeps all earlier
// corrections reachable without replaying the route.
let previousAnswer = '';

function introduceAnswer() {
  const bubble = document.querySelector('#app main .last-answer');
  const text = bubble?.textContent || '';
  if (bubble && text !== previousAnswer && !reduceMotion.matches && bubble.animate) {
    bubble.animate(
      [
        {
          opacity: 0.48,
          transform: 'translateY(5px)',
        },
        {
          opacity: 1,
          transform: 'none',
        },
      ],
      {
        duration: 150,
        easing: 'ease-out',
      },
    );
  }
  previousAnswer = text;
}

export { introduceAnswer };
