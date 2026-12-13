import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { AnswerHistoryRow } from './AnswerHistoryRow';
import { fieldLabel } from '../../../shared/ui/field-style';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { TextInput } from '../../../shared/ui/TextInput';
import { editCommand } from '../model/stages';
import { btn } from '../../shell/ui/base';
import { textValue } from '../../../shared/model/text';
const go = (t, k = 'next') => btn(k, t, 'go sg:w-full', 'primary');
const field = (data, k, t, ph, type: React.ComponentProps<typeof TextInput>['type'] = 'text') => (
  <label className={fieldLabel}>
    {t}
    <TextInput maxLength={estimateLimits.text} data-field={k} type={type} placeholder={ph} defaultValue={textValue(data[k])} />
  </label>
);
function pick(k, arr, stack, selected) {
  return (
    <div className={stack ? 'stack sg:grid sg:gap-2' : 'grid sg:grid sg:grid-cols-2 sg:gap-2'}>
      {arr.map((v, _index) => (
        <OptionButton
          variant={stack ? 'row' : 'tile'}
          key={_index}
          data-key={k}
          aria-pressed={selected === v}
        >
          {v}
        </OptionButton>
      ))}
    </div>
  );
}
const historyRow = (action, title, value) => (
  <AnswerHistoryRow command={action} label={title}>{textValue(value)}</AnswerHistoryRow>
);
const group = (k, t, v) => historyRow(editCommand(k), t, v);
export { go, field, pick, historyRow, group };
