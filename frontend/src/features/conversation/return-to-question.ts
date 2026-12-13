import { positionChatTurn } from '../navigation/controller/chat-position';
import { restoreReadingPosition } from '../navigation/controller/focus';
import { focusPoint } from '../../shared/browser/focus';
import { visibleBounds } from '../shell/controller/reading-position';

type ReplyPosition = { reply: string; action: string; top: number };
type FieldPosition = { turn: string; top: number; start: number | null; end: number | null };
type ChatReturn = boolean | ReplyPosition | FieldPosition;
const replyField = ':is(#chatStreet,#chatStopNote,[data-trip-reply] input):not(:placeholder-shown)';

// If the question is still visible, the customer can continue typing. While
// reading older answers, keep the edited bubble under the user's finger.
export function chatEditReturn(trigger: HTMLButtonElement): ChatReturn {
  const reply = trigger.closest<HTMLElement>('[data-chat-reply]')?.dataset.chatReply;
  const action = trigger.dataset.chatEdit;
  const current = document.querySelector('#chat-question, [data-chat-review]');
  if (!reply || !action || !current) return true;
  const bounds = visibleBounds({ padded: false });
  const rect = current.getBoundingClientRect();
  if (!current.hasAttribute('data-chat-review') && rect.top < bounds.bottom && rect.bottom > bounds.top) {
    const turn = current.closest<HTMLElement>('[data-chat-question]');
    const field = turn?.querySelector<HTMLInputElement | HTMLTextAreaElement>(replyField);
    if (turn?.dataset.chatQuestion && field) {
      const box = field.getBoundingClientRect();
      if (box.top >= bounds.top && box.bottom <= bounds.bottom) {
        return {
          turn: turn.dataset.chatQuestion,
          top: box.top,
          start: field.selectionStart,
          end: field.selectionEnd,
        };
      }
    }
    return true;
  }
  return { reply, action, top: trigger.getBoundingClientRect().top };
}

export function continueConversation(turn: HTMLElement, onSettled: () => void) {
  const field = turn.querySelector(replyField);
  focusPoint(field || turn.querySelector('#chat-question') || turn);
  positionChatTurn(turn, { onSettled });
}

function restoreReply(position: ReplyPosition) {
  const bubble = document.querySelector('[data-chat-reply="' + CSS.escape(position.reply) + '"]');
  const target =
    bubble?.querySelector('[data-chat-edit="' + CSS.escape(position.action) + '"]') ||
    bubble?.querySelector('[data-chat-edit]');
  if (!target) return false;
  restoreReadingPosition(target, position.top);
  return true;
}

export function resumeChatQuestion(visit?: {
  chatReturn?: ChatReturn;
  trigger?: string;
  chatStreet?: string;
  chatNote?: string;
  chatText?: string;
}) {
  if (!visit?.chatReturn) return false;
  const turn = document.querySelector<HTMLElement>('[data-chat-question],[data-chat-review]');
  if (!turn) return false;
  const anchor = visit.chatReturn;
  delete visit.chatReturn;
  delete visit.trigger;
  if (anchor !== true && 'reply' in anchor && restoreReply(anchor)) return true;
  const target =
    (visit.chatStreet !== undefined && turn.querySelector('#chatStreet')) ||
    (visit.chatNote !== undefined && turn.querySelector('#chatStopNote')) ||
    (visit.chatText !== undefined && turn.querySelector('[data-trip-reply] input')) ||
    turn.querySelector('#chat-question') ||
    turn;
  // A changed reply can add or remove an inline tip above the text in progress.
  // Anchor the field itself, and never apply its caret to a replacement question.
  if (
    anchor !== true &&
    'turn' in anchor &&
    turn.dataset.chatQuestion === anchor.turn &&
    (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
  ) {
    restoreReadingPosition(target, anchor.top, turn.querySelector('#chat-question'));
    if (anchor.start !== null && anchor.end !== null && target.selectionStart !== null)
      target.setSelectionRange(anchor.start, anchor.end);
  } else {
    focusPoint(target);
    positionChatTurn(turn);
  }
  // WebKit can keep the page inert until the closing dialog leaves the top layer.
  if (document.activeElement !== target)
    requestAnimationFrame(() => {
      if (
        target?.isConnected &&
        document.activeElement === document.body &&
        !document.querySelector('dialog[open]')
      )
        focusPoint(target);
    });
  return true;
}
