import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { Button } from '../../../shared/ui/Button';
import { MoveDateField, storageResult } from './ScheduleFields';
import { QuestionActions } from '../../../shared/ui/QuestionActions';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { PickupDateField } from './PickupDateField';
import { today } from '../../../entities/schedule/model/dates';

export function StorageDateTurn({ estimate, pickup }: { estimate: EstimateForm; pickup: boolean }) {
  return <section id="dateQuestion" data-chat-form="storage" className="sg:grid sg:gap-2">
    {pickup ? <>
      <PickupDateField estimate={estimate} field="pickupDate" surface="chat" />
      {estimate.pickupDate && storageResult(estimate)}
    </> : <>
      <div className="sg:[&_[data-feedback-slot]:empty]:hidden sg:[&_.schedule-entry]:m-0">
        <MoveDateField data={estimate} />
      </div>
      <QuestionActions label="짐 맡기는 날 빠른 답변">
        <Button type="button" variant="assist" data-act="storeToday" aria-pressed={estimate.date === today()}><ActionIcon name="date" />오늘 맡겨요</Button>
        <Button type="button" variant="assist" data-act="deferDate"><ActionIcon name="clock" />아직 미정이에요</Button>
      </QuestionActions>
      {(estimate.period || estimate.date && estimate.date !== today()) &&
        <ReplyChoice data-act="keepStoreDate">이 날짜로 할게요</ReplyChoice>}
    </>}
  </section>;
}
