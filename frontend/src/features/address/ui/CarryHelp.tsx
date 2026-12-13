import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { canAskStopHelpers } from '../../../entities/address/model/transport-options';
import {
  names,
  helperAnswer,
  band,
  customerHelpers,
  canOfferHelp,
  helperChoices,
  homeCarry,
} from '@move-estimate-lab/quote-domain';
import { textValue } from '../../../shared/model/text';
import { btn } from '../../shell/ui/base';
import { estimateWithHelp } from '../../../entities/quote/model/alternatives';
import { needsHelperAnswer } from '../../../entities/plan/model/conditions';
import { options } from '../../../shared/select/ui/NativeOptions';
function helperQuestion(data) {
  const current = [0, 1].map((i) => helperAnswer(data, i));
  const answers = [
    ['있음', '함께 옮길 수 있어요'],
    ['없음', '함께 들 사람이 없어요'],
    ['미정', '아직 모르겠어요'],
  ];
  return (
    <section id="helperQuestion" className="sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:py-4">
      <h1 className="sg:m-0 sg:text-[length:var(--question-size)] sg:leading-[1.34] sg:font-[var(--weight-question)] sg:text-ink">두 곳 모두 기사님과 짐을 들 수 있나요?</h1>
      <div className="stack sg:mt-3 sg:grid sg:gap-2">
        {answers.map(([value, label], _index4) => (
          <OptionButton variant="row" className="sg:flex sg:flex-col sg:items-start sg:gap-1"
            key={_index4}
            data-act="answerHelp"
            data-value={value}
            aria-pressed={current.every((v) => v === value)}
          >
            {label}
            {value === '미정' ? (
              ''
            ) : (
              <small className="help-total sg:block sg:text-note sg:font-normal sg:text-muted">
                {'예상 '}
                {band(estimateWithHelp(data, value))}
                {value === '없음' ? ' · 추가 인력 1명 포함' : ''}
              </small>
            )}
          </OptionButton>
        ))}
      </div>
      {!needsHelperAnswer(data)
        ? btn(
            'keepHelp',
            '기존 답 유지 · 출발 ' + customerHelpers(data, 0) + ' / 도착 ' + customerHelpers(data, 1),
            'text-action', "text",
          )
        : ''}
    </section>
  );
}

function helperField(data, i, attr, standalone = false, onSelect?: (value: string) => void) {
  if (!canOfferHelp(data)) return '';
  const key = 'helpers' + i;
  const title = names[i] + '에서 함께 짐을 들 분';
  const field = (
    <div className="carry-help sg:mb-2 sg:[--choice-frame:1px_solid_var(--field-line)] sg:[--choice-radius:var(--control-radius)] sg:[--choice-padding:10px_12px]">
      <select
        id={standalone ? 'stopHelpers' + i : undefined}
        aria-label={title}
        {...(attr && {[attr]: key})}
        onChange={onSelect && (e => onSelect(e.currentTarget.value))}
      >
        {options(helperChoices, data[key], homeCarry(data) && data[key] ? '' : '인원 선택')}
      </select>
      {!standalone && <p className="rate-caption">
        {homeCarry(data)
          ? '추가 인력 1명분은 한 번만 반영'
          : '추가 인력비 별도'}
      </p>}
    </div>
  );
  if (standalone) return field;
  return (
    <details className="optional-help" hidden={!canAskStopHelpers(data, i)} open={data[key] && !homeCarry(data)}>
      <DisclosureSummary>
        <span>{title}</span>
        <strong data-carry-value={key}>{textValue(data[key] || '선택')}</strong>
      </DisclosureSummary>
      {field}
    </details>
  );
}

export { helperField, helperQuestion };
