import { stage } from '../../features/navigation/model/stages';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { needsPickupTime } from '../../entities/schedule/model/dates';
import { StorageSchedule } from '../../features/plan/ui/StorageSchedule';
import { MoveDateField, PickupTimeField } from '../../features/plan/ui/ScheduleFields';
import { cargoQuestion } from '../../features/plan/ui/PlanRecap';
import { showingTrip } from '../../features/navigation/current-trip';
import { movingIllustration } from '../../features/shell/ui/art';
import { go } from '../../features/navigation/ui/QuestionControls';

export function travelExtras() {
  if (questionFlow.edit) return '';
  if (!vehicleOnly(d))
    return questionFlow.step === stage.origin && needsPickupTime(d) ? (
      <PickupTimeField data={d} attr="data-field" />
    ) : (
      ''
    );
  if (questionFlow.step === stage.origin) return d.size === truck ? cargoQuestion(d) : '';
  if (!showingTrip()) return '';
  return (
    <>
      <section id="dateQuestion" className="trip-date sg:grid sg:gap-3 sg:rounded-[18px] sg:bg-surface sg:p-4">
        {hasStorage(d) ? <StorageSchedule data={d} /> : (
          <>
            <h2 className="scene-title sg:m-0 sg:flex sg:items-center sg:justify-between sg:gap-3 sg:text-[length:var(--question-size)] sg:leading-tight">짐은 언제 도착지에서 받으세요?{movingIllustration('date')}</h2>
            <MoveDateField data={d} surface="schedule" />
            <PickupTimeField data={d} attr="data-field" />
          </>
        )}
      </section>
      {(d.date || d.period || d.dateDeferred || hasStorage(d)) && go('도착지 입력하기', 'continueTrip')}
    </>
  );
}
