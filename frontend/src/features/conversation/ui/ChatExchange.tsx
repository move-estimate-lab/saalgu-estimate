import type { Turn } from '../model/turn';
import { InlineHelp } from '../../../shared/ui/InlineHelp';
import { Button } from '../../../shared/ui/Button';

const reply =
  'sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:max-w-[92%] sg:items-center sg:gap-x-1 sg:justify-self-end sg:rounded-[16px_5px_16px_16px] sg:bg-peach sg:pl-4 sg:pr-1 sg:text-base sg:font-action';
const historyQuestion =
  'sg:w-fit sg:max-w-[92%] sg:rounded-[5px_16px_16px] sg:bg-surface sg:px-3.5 sg:py-2.5 sg:text-note sg:leading-normal sg:text-muted sg:break-keep';

export function ChatExchange({ turn, onEdit }: { turn: Turn; onEdit: (trigger: HTMLButtonElement) => void }) {
  return (
    <li className="sg:grid sg:min-w-0 sg:gap-1.5" data-chat-reply={turn.id}>
      {turn.kind !== 'condition' && (
        <p className={historyQuestion + (turn.stop ? ' sg:[@media(max-height:720px)]:hidden' : '')}>
          {turn.question}
        </p>
      )}
      {turn.stop && turn.edit ? (
        <Button
          type="button"
          variant="row"
          data-act={turn.edit.action}
          aria-label={turn.edit.label + ' 수정'}
          aria-describedby={turn.id + '-address'}
          aria-haspopup="dialog"
          className={
            reply +
            ' sg:min-w-0 sg:w-fit! sg:bg-peach! sg:text-start sg:leading-snug sg:[@media(max-height:720px)]:max-w-full'
          }
        >
          <span id={turn.id + '-address'} className="sg:min-w-0 sg:py-2 sg:break-keep sg:[overflow-wrap:anywhere] sg:[@media(max-height:720px)]:py-1.5">
            <span className="sg:mr-2 sg:hidden sg:text-note sg:text-muted sg:[@media(max-height:720px)]:inline">
              {turn.stop.label}
            </span>
            {turn.answer}
            {turn.stop.unit && <span className="sg:block sg:font-normal sg:text-muted sg:[@media(max-height:720px)]:inline-block sg:[@media(max-height:720px)]:ml-1 sg:[@media(max-height:720px)]:before:content-['·_']">{turn.stop.unit}</span>}
          </span>
          <span className="sg:min-w-touch sg:text-center sg:text-note sg:text-accent">수정</span>
        </Button>
      ) : (
        <div className={reply}>
          <span className="sg:min-w-0 sg:py-2.5 sg:whitespace-pre-line sg:break-keep sg:[overflow-wrap:anywhere]">
            {turn.kind === 'condition' && turn.edit && turn.edit.label + ' · '}
            {turn.answer}
          </span>
          {turn.edit && (
            <Button
              type="button"
              variant="link"
              size="compact"
              className="sg:min-w-touch sg:shrink-0"
              aria-label={turn.edit.label + ' 수정'}
              aria-haspopup="dialog"
              data-chat-edit={turn.edit.action}
              onClick={(event) => onEdit(event.currentTarget)}
            >
              수정
            </Button>
          )}
          {turn.included && (
            <Button
              type="button"
              variant="text"
              size="compact"
              onClick={(event) => onEdit(event.currentTarget)}
              aria-label={turn.included.edit.label + ' 수정'}
              aria-haspopup="dialog"
              data-chat-edit={turn.included.edit.action}
              className="sg:col-span-full sg:mr-2 sg:flex sg:items-center sg:justify-between sg:gap-3 sg:rounded-none! sg:min-w-[min(11em,100%)] sg:border-t! sg:border-t-accent/15! sg:px-0! sg:text-left sg:text-[14px]"
            >
              <span>{turn.included.label}</span>
              <span className="sg:shrink-0 sg:text-accent">변경</span>
            </Button>
          )}
        </div>
      )}
      {turn.help && (
        <div className="sg:grid sg:min-w-0 sg:-my-1">
          <InlineHelp label={turn.help.title}>{turn.help.body}</InlineHelp>
        </div>
      )}
    </li>
  );
}
