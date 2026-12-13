import type { PlanQuestionView } from '../adapter/plan-question';
import { ServiceOptions } from './ServiceOptions';
import { cargoQuestion } from './PlanRecap';
import { PlanTitle } from './PlanTitle';
import { MoveDateField, KitchenPackingField, PickupTimeField } from './ScheduleFields';
import { go } from '../../navigation/ui/QuestionControls';
import { InventoryTurn } from '../../inventory/ui/InventoryTurn';
import { StorageSchedule } from './StorageSchedule';
import { vanScopeView } from '../van-plan';
import { VanScope } from './VanScope';
import { helperQuestion } from '../../address/ui/CarryHelp';

function serviceEditor({estimate:d, saveLabel, serviceOnly}: PlanQuestionView) {
  return (
    <>
      <section className="service-question sg:[&>h1]:mb-0 sg:[&>h1]:text-[23px] sg:[&>h1]:font-label service-editor">
        <h1>이사 방식을 선택해 주세요</h1>
        <ServiceOptions estimate={d} editing={serviceOnly} surface="editor" />
      </section>
      {d.type ? go(saveLabel) : ''}
    </>
  );
}

function plan(view: PlanQuestionView) {
  const {estimate:d, question, surface, serviceOnly, van, schedule} = view;
  if (question === 'edit-scope') return serviceEditor(view);
  if (question === 'inventory') return <InventoryTurn estimate={d} />;
  if (question === 'van-scope') return <VanScope scope={vanScopeView(d)} />;
  if (question === 'scope')
    return (
      <>
        {van ? cargoQuestion(d) : ''}
        <section className="service-question sg:[&>h1]:mb-0 sg:[&>h1]:text-[23px] sg:[&>h1]:font-label">
          {surface === 'editor' && <h1>{van ? '어디까지 옮길까요?' : '어디까지 맡기고 싶으세요?'}</h1>}
          <ServiceOptions estimate={d} editing={serviceOnly} surface={surface} />
        </section>
      </>
    );
  if (question === 'help') return helperQuestion(d);
  const choices = !schedule.showKitchen ? null : (
    <KitchenPackingField data={d} layout={surface === 'chat' ? 'chat' : question === 'kitchen' ? 'question' : 'summary'} />
  );
  if (question === 'kitchen') return <section className="question">{choices}</section>;
  const { inlineDate, next } = schedule;
  const html = (
    <section className="question">
      {choices}
      <section id="dateQuestion">
        {schedule.stored ? (
          <StorageSchedule data={d} />
        ) : (
          <>
            {surface === 'editor' && <PlanTitle illustration="date">짐은 언제 새집에서 받으세요?</PlanTitle>}
            <MoveDateField data={d} surface={surface === 'chat' ? 'chat' : 'schedule'} allowDefer={inlineDate} />
            {schedule.showPickupTime ? (
              <PickupTimeField layout="schedule" data={d} attr="data-field" />
            ) : (
              ''
            )}
          </>
        )}
      </section>
    </section>
  );
  if (schedule.saveLabel)
    return (
      <>
        {html}
        {go(schedule.saveLabel)}
      </>
    );
  return surface !== 'chat' && next ? (
    <>
      {html}
      {go(next.label, next.command)}
    </>
  ) : (
    html
  );
}

export { plan };
