import { useSyncExternalStore, type ReactNode } from 'react';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';
import { savedPlans, subscribePlans } from '../../draft/plan-library';

const hasPlans = () => savedPlans().length > 0;

export function SavedEstimatesEntry({ children }: { children: ReactNode }) {
  const available = useSyncExternalStore(subscribePlans, hasPlans);
  if (!available) return children;
  return (
    <Button
      type="button"
      variant="text"
      size="compact"
      data-tool="savedLibrary"
      aria-haspopup="dialog"
      className="sg:inline-flex sg:items-center sg:gap-1.5 sg:text-accent! sg:pl-0! sg:[&_svg]:size-4"
    >
      <ActionIcon name="save" /> 저장한 견적 보기
    </Button>
  );
}
