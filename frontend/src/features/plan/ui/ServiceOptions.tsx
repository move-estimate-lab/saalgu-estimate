import { ServiceChoices } from './ServiceChoices';
import { householdScope } from '../../../entities/plan/services/edit-scope';
import { vanCarryChoices } from '../../../entities/plan/model/service-cards';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { toolBtn } from '../../../shared/ui/actions';
import { QuestionActions } from '../../../shared/ui/QuestionActions';
import { truck } from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { KitchenPackingField } from './ScheduleFields';

type Props = {
  estimate: EstimateForm;
  surface: 'chat' | 'editor' | 'sheet' | 'review';
  editing: boolean;
};

export function ServiceOptions({ estimate, surface, editing }: Props) {
  const chat = surface !== 'editor';
  const { value: selectedPacking, cards } = householdScope(estimate, editing);
  const tools = (
    <>
      {toolBtn(
        'compare',
        <>
          {chat && <ActionIcon name="compare" />}
          비용 비교
          {!chat && <ActionIcon name="next" />}
        </>,
        '',
        chat
          ? 'compare-choice'
          : 'compare-choice sg:flex sg:items-center sg:justify-center sg:gap-1.5 sg:[&_svg]:size-4',
        chat ? 'assist' : 'accent',
      )}
      {toolBtn(
        'findService',
        <>
          {chat && <ActionIcon name="guide" />}
          추천받기
          {!chat && <ActionIcon name="next" />}
        </>,
        '',
        chat
          ? 'compare-choice'
          : 'compare-choice sg:flex sg:items-center sg:justify-center sg:gap-1.5 sg:[&_svg]:size-4',
        chat ? 'assist' : 'accent',
      )}
    </>
  );
  const compare = (
    <QuestionActions
      label="이사 방식 선택 도움"
      className={surface === 'editor' ? 'scope-links sg:my-3' : surface === 'chat' ? 'scope-links sg:mt-3 sg:[@media(max-height:510px)]:mt-2' : 'scope-links'}
    >
      {tools}
    </QuestionActions>
  );
  if (estimate.size === truck)
    return (
      <>
        {!chat && compare}
        <ServiceChoices choices={vanCarryChoices} selected={selectedPacking} editing={editing} />
        {chat && compare}
        {toolBtn('allVanRates', '다른 이사 방식 비교 ›', '', 'scope-compare sg:w-full sg:mt-2', 'link')}
      </>
    );
  return (
    <>
      {!chat && compare}
      <ServiceChoices choices={cards} selected={selectedPacking} editing={editing}>
        {editing && surface === 'editor' && <KitchenPackingField data={estimate} layout="edit" />}
      </ServiceChoices>
      {/* The transcript already has its own kitchen answer. The quote groups both controls in one row. */}
      {surface === 'review' && <KitchenPackingField data={estimate} layout="sheet" />}
      {chat && compare}
    </>
  );
}
