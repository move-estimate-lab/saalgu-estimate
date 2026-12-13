import { useActiveDial } from '../hooks/useActiveDial';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';

export function CallEntry({ variant = 'header' }: { variant?: 'header' | 'resume' }) {
  const active = useActiveDial();
  const resume = variant === 'resume';
  if (resume && !active) return null;
  const label = active ? '상담번호 확인·폐기' : '직접 전화 걸기 안내';
  return (
    <Button type="button" variant="accent" size={resume ? 'compact' : 'icon'} shape={resume ? 'rounded' : 'round'}
      data-act="quickDial" aria-haspopup="dialog" aria-label={label} title={label}
      className={resume ? 'sg:flex sg:items-center sg:gap-2' : 'link sg:relative'}>
      <ActionIcon name="phone" />
      {resume ? label : active && (
        <span aria-hidden="true" className="sg:absolute sg:right-0.5 sg:top-0.5 sg:size-2.5 sg:rounded-full sg:bg-action sg:ring-2 sg:ring-surface" />
      )}
    </Button>
  );
}
