import { Button } from '../../../shared/ui/Button';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { useConversationScroll } from '../hooks/useConversationScroll';

export function ConversationJump() {
  const { label, jump } = useConversationScroll();
  if (!label) return null;
  return (
    <Button
      type="button"
      variant="accent"
      size="compact"
      data-chat-history=""
      onClick={jump}
      className="sg:flex sg:w-full sg:items-center sg:justify-center sg:gap-1.5 sg:min-h-12 sg:break-keep sg:[&_svg]:size-4 sg:[&_svg]:rotate-90"
    >
      {label}
      <ActionIcon name="next" />
    </Button>
  );
}
