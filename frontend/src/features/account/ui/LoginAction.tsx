import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';
export function LoginAction({ label, variant = 'link' }: { label: string; variant?: 'link' | 'contact' }) {
  return (
    <Button
      variant={variant === 'contact' ? 'text' : 'link'}
      type="button"
      data-act="accountContact"
      className="account-action sg:inline-flex sg:items-center sg:justify-self-start sg:gap-1.5 sg:pr-0! sg:[&_svg]:size-4"
      aria-haspopup="dialog"
    >
      {variant === 'contact' && <ActionIcon name="account" />}
      {label}
    </Button>
  );
}
