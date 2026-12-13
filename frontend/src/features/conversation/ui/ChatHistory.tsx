import type { Turn } from '../model/turn';
import { ChatExchange } from './ChatExchange';

export function ChatHistory({
  turns,
  onEdit,
}: {
  turns: Turn[];
  onEdit: (trigger: HTMLButtonElement) => void;
}) {
  if (!turns.length) return null;
  return (
    <ol
      id="chat-past"
      aria-label="이전 대화"
      className="sg:m-0 sg:grid sg:list-none sg:gap-5 sg:p-0 sg:pt-5 sg:pb-2"
    >
      {turns.map((turn) => (
        <ChatExchange key={turn.id} turn={turn} onEdit={onEdit} />
      ))}
    </ol>
  );
}
