import { OptionButton } from '../../../shared/ui/OptionButton';
import { SegmentButton } from '../../../shared/ui/SegmentButton';
import { TextInput } from '../../../shared/ui/TextInput';
import { Button } from '../../../shared/ui/Button';
import { approximateMonthChoices } from '../services/month';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { today } from '../../../entities/schedule/model/dates';
import { textValue } from '../../../shared/model/text';
import { toolBtn } from '../../../shared/ui/actions';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { band, money } from '@move-estimate-lab/quote-domain';
import { dateLabel } from '../../../entities/schedule/model/date-label';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
function nearbyMonths(selection) {
  return (
    <div className="nearby-months sg:mb-3 sg:flex sg:gap-2">
      {approximateMonthChoices(today()).map(({ label, number, value }) => {
        return (
          <OptionButton
            variant="chip"
            className="sg:flex-1"
            key={value}
            type="button"
            data-tool="monthOnly"
            data-value={value}
            aria-pressed={selection.calendarPeriod === value}
          >
            {label}
            {' ('}
            {number}월)
          </OptionButton>
        );
      })}
    </div>
  );
}
function calendarPanel(x, month, selection, mode, calendar) {
  const approximate = mode === 'period';
  const plain = !!selection.field;
  const modes = !plain && (
    <div
      className="schedule-options sg:[&_button]:px-1! sg:max-[359px]:[&_button]:text-[13px]! sg:mb-3 sg:grid sg:auto-cols-fr sg:grid-flow-col sg:gap-0.5 sg:rounded-control sg:bg-paper sg:p-1"
      role="group"
      aria-label="일정 입력 방법"
    >
      <SegmentButton type="button" data-tool="showCalendar" aria-pressed={!approximate}>
        날짜 선택
      </SegmentButton>
      <SegmentButton type="button" data-tool="jumpPeriod" aria-pressed={approximate}>
        대략적인 시기
      </SegmentButton>
    </div>
  );
  if (approximate)
    return (
      <>
        <PanelFrame.ToolBody>
          {modes}
          <label
            className="period-title sg:mb-3 sg:mt-5 sg:block sg:text-[18px] sg:font-label"
            htmlFor="periodInput"
          >
            {hasStorage(x) ? '언제 짐을 맡기실 예정인가요?' : '언제쯤 이사할 예정인가요?'}
          </label>
          {nearbyMonths(selection)}
          <form id="periodForm">
            <TextInput
              className="sg:w-full"
              id="periodInput"
              aria-label="희망 시기 직접 입력"
              name="period"
              required={true}
              maxLength={60}
              placeholder="예) 3월 중순, 평일 가능"
              defaultValue={textValue(selection.calendarPeriod)}
            />
          </form>
        </PanelFrame.ToolBody>
        <PanelFrame.Footer>
          <Button variant="primary" className="go" form="periodForm">
            희망 시기 저장
          </Button>
        </PanelFrame.Footer>
      </>
    );
  const {
    year,
    m,
    start,
    todayMonth,
    dateOnly,
    selectedRate,
    nearby,
    delta,
    selectedQuote,
    cells: days,
  } = calendar;
  const cells = days.map(({ day, number, quote: q, past, current, rate }) => {
    return (
      <button
        className="sg:group sg:m-0 sg:grid sg:min-h-touch sg:w-full sg:min-w-0 sg:place-content-center sg:justify-items-center sg:rounded-control sg:border-0 sg:bg-transparent sg:px-1 sg:py-0.5 sg:text-ink sg:leading-[1.25] sg:tabular-nums sg:enabled:active:bg-peach sg:aria-pressed:bg-peach sg:aria-pressed:shadow-[inset_0_0_0_1.5px_var(--fruit)] sg:disabled:text-muted sg:disabled:opacity-40"
        type="button"
        key={day}
        data-tool="day"
        data-value={day}
        aria-pressed={day === selection.calendarChoice}
        disabled={past}
        aria-current={current ? 'date' : undefined}
        aria-label={
          day + ' ' + (past ? '선택 불가' : plain ? '' : dateOnly ? '날짜 추가 비용 ' + money(rate) : band(q))
        }
      >
        <b className="sg:font-label sg:group-aria-[current=date]:underline sg:decoration-focus sg:underline-offset-4 sg:group-aria-pressed:no-underline">
          {number}
        </b>
        <small
          hidden={!selection.showDayRates}
          className="sg:mt-0.5 sg:min-h-[1.3em] sg:text-[12px] sg:leading-[1.3] sg:text-muted sg:group-aria-pressed:text-accent"
        >
          {selection.showDayRates && !past ? (dateOnly ? '+' + rate : q.low + '~') : ''}
        </small>
      </button>
    );
  });
  return (
    <>
      <PanelFrame.ToolBody>
        {modes}
        <div className="calendar-controls sg:grid sg:gap-1 sg:[@media(max-height:700px)]:flex sg:[@media(max-height:700px)]:flex-wrap sg:[@media(max-height:700px)]:items-center">
          <div className="month-head sg:grid sg:min-w-max sg:flex-1 sg:grid-cols-[44px_minmax(max-content,1fr)_44px] sg:items-center">
            {month > todayMonth ? (
              <Button
                variant="text"
                type="button"
                size="icon"
                data-tool="month"
                data-value="-1"
                aria-label="이전 달"
              >
                <ActionIcon name="back" />
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant="text"
              type="button"
              className="calendar-month sg:max-[366px]:px-0! sg:inline-flex sg:items-center sg:justify-self-center sg:gap-1 sg:whitespace-nowrap sg:text-[17px] sg:font-label"
              data-tool="chooseMonth"
              aria-expanded={selection.choosingMonth}
              aria-label={year + '년 ' + m + '월, 연월 변경'}
            >
              {year}년 {m}월{' '}
              <span
                aria-hidden="true"
                className="sg:mb-1 sg:size-2 sg:rotate-45 sg:border-r sg:border-b sg:border-muted"
              />
            </Button>
            <Button
              variant="text"
              type="button"
              size="icon"
              data-tool="month"
              data-value="1"
              disabled={Boolean(selection.maxMonth && month >= selection.maxMonth)}
              aria-label="다음 달"
            >
              <ActionIcon name="next" />
            </Button>
          </div>
          {selection.choosingMonth && (
            <form
              id="monthJump"
              className="sg:order-3 sg:my-2 sg:flex sg:basis-full sg:items-end sg:gap-2 sg:[&_label]:m-0 sg:[&_label]:grid sg:[&_label]:min-w-0 sg:[&_label]:flex-1 sg:[&_label]:gap-1"
              key={month}
            >
              <label>
                연도
                <TextInput
                  name="year"
                  type="number"
                  min={Number(todayMonth.slice(0, 4))}
                  max={selection.maxMonth?.slice(0, 4) || '9999'}
                  required
                  defaultValue={year}
                />
              </label>
              <label>
                월
                <select name="month" defaultValue={m}>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}월
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="secondary" size="compact" type="submit">
                이동
              </Button>
            </form>
          )}
          {!plain && (
            <div className="rate-toggle sg:flex sg:items-center sg:justify-between sg:gap-2 sg:[@media(max-height:700px)]:ml-auto sg:[@media(max-height:700px)]:min-w-[116px] sg:max-[366px]:min-w-0!">
              <small className="sg:text-[13px] sg:text-muted sg:[@media(max-height:700px)]:hidden">
                {selection.showDayRates ? (dateOnly ? '추가 비용 · 만 원' : '예상 시작가 · 만 원') : ''}
              </small>
              <button
                type="button"
                className="day-rates sg:max-[366px]:[@media(max-height:700px)]:w-[78px] sg:max-[366px]:[@media(max-height:700px)]:justify-center sg:max-[366px]:[@media(max-height:700px)]:rounded-control sg:max-[366px]:[@media(max-height:700px)]:bg-paper sg:max-[366px]:[@media(max-height:700px)]:aria-pressed:bg-peach sg:max-[366px]:[@media(max-height:700px)]:aria-pressed:text-accent sg:group sg:ml-auto sg:inline-flex sg:min-h-touch sg:items-center sg:gap-2 sg:border-0 sg:bg-transparent sg:px-1 sg:text-[14px] sg:text-ink"
                aria-label="날짜별 비용"
                data-tool="toggleDayRates"
                aria-pressed={selection.showDayRates}
              >
                <b className="sg:font-label sg:group-aria-pressed:[@media(max-height:700px)]:hidden">
                  날짜별 비용
                </b>
                <small className="sg:hidden sg:text-[13px] sg:group-aria-pressed:[@media(max-height:700px)]:block">
                  {dateOnly ? '추가 비용' : '시작가'}
                  <br />
                  (만 원)
                </small>
                <span
                  aria-hidden="true"
                  className="sg:max-[366px]:[@media(max-height:700px)]:hidden sg:flex sg:h-[22px] sg:w-9 sg:items-center sg:rounded-full sg:bg-muted sg:p-[3px] sg:after:size-4 sg:after:rounded-full sg:after:bg-surface sg:after:content-[''] sg:group-aria-pressed:justify-end sg:group-aria-pressed:bg-action"
                />
              </button>
            </div>
          )}
        </div>
        <div
          className={
            'calendar sg:mb-3 sg:mt-1 sg:grid sg:grid-cols-7 sg:gap-y-0.5 sg:text-center sg:tabular-nums' +
            (selection.showDayRates ? ' with-rates' : '')
          }
        >
          {[...'일월화수목금토'].map((v, _index8) => (
            <span className="sg:py-1 sg:text-[13px] sg:font-label sg:text-muted" key={_index8}>
              {v}
            </span>
          ))}
          {Array.from(
            {
              length: start,
            },
            (_, day) => (
              <i key={day} />
            ),
          )}
          {cells}
        </div>
        {selection.calendarChoice && (
          <div
            className={
              'date-preview sg:mt-2 sg:grid sg:content-center sg:gap-y-1 sg:border-t sg:border-divider sg:pt-3 sg:text-muted' +
              (!plain && !dateOnly ? ' sg:min-h-[7.25rem]' : '')
            }
          >
            <div className="sg:flex sg:flex-wrap sg:items-baseline sg:justify-between sg:gap-x-1 sg:text-[15px]">
              <span>{textValue(dateLabel(selection.calendarChoice))}</span>
              {!plain && (
                <strong className="sg:text-[20px] sg:max-[359px]:text-[17px] sg:text-ink sg:tabular-nums">
                  {dateOnly ? '추가 ' + money(selectedRate.amount) : band(selectedQuote)}
                </strong>
              )}
            </div>
            {!plain && (
              <div className="sg:flex sg:flex-wrap sg:justify-between sg:gap-x-2 sg:text-[14px]">
                {selectedRate.amount ? (
                  <span className="date-charge">
                    {selectedRate.label} 할증 {money(selectedRate.amount)}
                    {dateOnly ? '' : ' 포함'}
                  </span>
                ) : (
                  !dateOnly && <span className="date-charge">날짜 할증 없음</span>
                )}
                {Boolean(delta) && (
                  <span className="sg:ml-auto sg:font-action">
                    기존 최저가 대비 {delta < 0 ? '−' : '+'}
                    {money(Math.abs(delta))}
                  </span>
                )}
              </div>
            )}
            {nearby &&
              toolBtn(
                'day',
                dateLabel(nearby.date) + ' · 시작가 ' + money(nearby.saving) + ' 더 저렴 ›',
                nearby.date,
                'text-action sg:justify-self-start sg:px-0!',
                'link',
              )}
          </div>
        )}
        {selection.field === 'callDate' && x.date && toolBtn('applyDay', '날짜 지우기', '', 'text-action', 'text')}
      </PanelFrame.ToolBody>
      {selection.calendarChoice && (
        <PanelFrame.Footer>
          {toolBtn('applyDay', '이 날짜로 선택', selection.calendarChoice, 'go', 'primary')}
        </PanelFrame.Footer>
      )}
    </>
  );
}
export { calendarPanel };
