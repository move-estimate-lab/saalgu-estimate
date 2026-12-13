import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import type { StopNumber } from '../../../entities/estimate/model/form';
import { TextInput } from '../../../shared/ui/TextInput';
import { fieldLabel } from '../../../shared/ui/field-style';

export function StopLocationField({
  field,
  name,
  disabled,
  value,
  onChange,
}: {
  field: 'area' | `handoff${StopNumber}`;
  name?: string;
  disabled?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const area = field === 'area';
  return (
    <label className={fieldLabel}>
      <span>
        {area ? '예상 지역' : '차량을 만날 곳'}{' '}
        <small className="sg:text-note sg:font-normal sg:text-muted">(선택)</small>
      </span>
      <TextInput
        maxLength={estimateLimits.text}
        name={name}
        disabled={disabled}
        data-field={onChange || name ? undefined : field}
        placeholder={disabled ? '주소를 정한 뒤 입력' : area ? '예) 서울 성동구' : '예) 101동 앞, 지상 주차장'}
        defaultValue={value || ''}
        onChange={onChange && ((event) => onChange(event.currentTarget.value))}
      />
    </label>
  );
}
