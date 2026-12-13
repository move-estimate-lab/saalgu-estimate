import type { CargoItem } from '../model/document';

type Props = { item: CargoItem; variant?: 'list' | 'document' };

export function CargoDescription({ item, variant = 'list' }: Props) {
  const print = variant === 'document';
  return (
    <span className="sg:block sg:min-w-0 sg:break-keep sg:[overflow-wrap:anywhere]">
      <strong className="cargo-name sg:text-[1em] sg:font-label">{item.name}</strong>
      {item.specification && (
        <span
          className={
            'cargo-spec sg:ms-1.5 sg:inline-block sg:max-w-full sg:align-baseline sg:font-normal ' +
            (print ? 'sg:text-[1em]' : 'sg:text-note sg:text-muted')
          }
        >
          {' '}
          {item.specification}
        </span>
      )}
      {item.notes.length > 0 && (
        <span
          className={
            'cargo-remark sg:mt-0.5 sg:flex sg:items-baseline sg:gap-2 sg:font-normal ' +
            (print ? 'sg:text-[.94em]' : 'sg:text-[13px] sg:leading-normal sg:text-muted')
          }
        >
          {print && <span className="sg:shrink-0 sg:text-muted">비고</span>}
          <span className="sg:whitespace-pre-line">{item.notes.join(' · ')}</span>
        </span>
      )}
    </span>
  );
}
