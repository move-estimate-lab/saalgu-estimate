import { TextInput } from '../../../shared/ui/TextInput';

const layouts = {
  reply: 'sg:flex sg:min-w-0 sg:flex-1 sg:items-center sg:gap-2 sg:px-2 sg:text-base sg:text-muted',
  field:
    'sg:mt-2 sg:grid sg:grid-cols-[minmax(0,1fr)_minmax(4rem,5rem)_auto] sg:min-h-touch sg:items-center sg:gap-2 sg:rounded-control sg:bg-paper sg:px-3 sg:py-2 sg:break-keep sg:text-note sg:font-action sg:text-ink',
  inline:
    'sg:grid sg:min-w-0 sg:items-center sg:gap-2 sg:grid-cols-[minmax(0,1fr)_5rem_auto] sg:break-keep sg:text-note sg:font-label sg:text-ink',
};

export function BoxCountField({
  count,
  onChange,
  variant = 'field',
}: {
  count?: number;
  onChange: (count?: number) => void;
  variant?: keyof typeof layouts;
}) {
  const reply = variant === 'reply';
  const Input = reply ? 'input' : TextInput;
  return (
    <label className={layouts[variant]}>
      {!reply && (
        <span>
          {variant === 'inline' ? '잔짐 수량' : '예상 수량'}{' '}
          <span className="sg:font-normal sg:text-muted">(선택)</span>
        </span>
      )}
      <Input
        aria-label="잔짐 예상 박스 수"
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        pattern="[0-9]*"
        className={
          reply
            ? 'sg:min-w-0 sg:flex-1 sg:border-0 sg:bg-transparent sg:px-1 sg:py-2 sg:text-ink sg:tabular-nums sg:outline-none'
            : 'sg:min-w-0 sg:text-center sg:tabular-nums'
        }
        placeholder={reply ? '옷·책·주방용품 예상 수량' : '수량'}
        value={count ?? ''}
        onChange={(event) => {
          const raw = event.currentTarget.value;
          if (!raw) onChange(undefined);
          else if (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) onChange(Number(raw));
        }}
      />
      <span className="sg:whitespace-nowrap">박스</span>
    </label>
  );
}
