import type { ReactNode } from 'react';
import { ChatExchange } from './ChatExchange';
import { ChatHistory } from './ChatHistory';
import type { Turn } from '../model/turn';

import type { QuestionView } from '../adapter/question-view';
import { face } from '../../shell/ui/base';

interface ThreadProps {
  thread: QuestionView;
  onEdit: (trigger: HTMLButtonElement) => void;
  children: ReactNode;
}

export function QuestionThread({ thread, onEdit, children }: ThreadProps) {
  const { current, earlier, recent, route } = thread;
  return (
    <>
      <ChatHistory turns={earlier} onEdit={onEdit} />
      <div data-chat-live="" className="sg:grid sg:min-w-0 sg:content-start sg:gap-5 sg:[@media(max-height:540px)]:has-[[data-inline-help]]:gap-2 sg:[@media(max-height:720px)]:has-[[data-chat-route]]:gap-2 sg:pt-4 sg:[@media(max-height:720px)]:has-[[data-chat-route]]:pt-2 sg:min-h-[calc(100svh-var(--top-bar,58px)-96px)]">
        {route && (
          <section data-chat-route="" aria-label="이동 경로" className="sg:min-w-0">
            <ol className="sg:m-0 sg:grid sg:list-none sg:gap-4 sg:p-0 sg:[@media(max-height:720px)]:gap-2">
              {route.map(turn => <ChatExchange key={turn.id} turn={turn} onEdit={onEdit} />)}
            </ol>
          </section>
        )}
        {recent && (
          <ol aria-label="직전 답변" className="sg:m-0 sg:list-none sg:p-0">
            <ChatExchange turn={recent} onEdit={onEdit} />
          </ol>
        )}
        <section data-chat-question={current.id} aria-labelledby="chat-question" className="sg:min-w-0">
          {children}
        </section>
      </div>
    </>
  );
}

export function ChatPrompt({ turn }: { turn: Turn }) {
  return (
    <div className="sg:@container/prompt sg:flex sg:items-start sg:gap-2">
      <span aria-hidden="true" className="sg:mt-1 sg:size-8 sg:shrink-0 sg:[&>svg]:block sg:[&>svg]:size-full">{face}</span>
      <h1 id="chat-question" tabIndex={-1}
        className="sg:min-w-0 sg:rounded-[5px_18px_18px] sg:bg-surface sg:px-4 sg:py-3 sg:text-[1.125rem] sg:@max-[13.5rem]/prompt:px-3 sg:@max-[13.5rem]/prompt:text-[1rem] sg:leading-snug sg:break-keep sg:text-balance sg:shadow-sm sg:focus:outline-none sg:forced-colors:focus:outline-auto">
        {turn.question}
      </h1>
    </div>
  );
}

export function ChatReplies({ children }: { children: ReactNode }) {
  return <div data-chat-replies="" className="sg:mt-3 sg:[@media(max-height:540px)]:mt-2 sg:grid sg:min-w-0 sg:grid-cols-[minmax(0,1fr)] sg:gap-2">
    {children}
  </div>;
}
