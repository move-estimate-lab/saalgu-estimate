import { scheduleReplies } from '../features/conversation/model/schedule-turns';
import { tripEntry, type TripTextField } from '../entities/schedule/model/requested-time';
import { TripTextReply } from '../features/plan/ui/TripReply';
import { RideReply } from '../features/plan/ui/RideReply';
import { VanChoices } from '../features/plan/ui/VanScope';
import { vanScopeView } from '../features/plan/van-plan';
import { KitchenChoices } from '../features/plan/ui/ScheduleFields';
import { PlanSelectionContext } from '../features/plan/hooks/usePlanChoice';
import { applyPlanAnswer } from '../entities/plan/services/selection';
import { customerPhotoSession } from '../features/inventory/customer-photos';
import { FeedbackSlot } from '../shared/ui/FeedbackSlot';
import { fieldLabel } from '../shared/ui/field-style';
import { TextInput } from '../shared/ui/TextInput';
import { entryAccount } from './account-login';
import { AccountContactSheet } from '../features/contact/ui/AccountContactSheet';
import { handoffSource } from './forms/contact-editor';
import { dialSummary } from '../features/consultation/handoff';
import { ManualAddressInput } from '../features/address/ui/ManualAddress';
import { Button } from '../shared/ui/Button';
import { DisclosureSummary } from '../shared/ui/DisclosureSummary';
import { link } from '../features/shell/ui/base';
import { textValue } from '../shared/model/text';
import { UnitAddressField } from '../features/address/ui/AddressFields';
import { go } from '../features/navigation/ui/QuestionControls';
import { customerPhotos } from '../features/inventory/customer-photos';
import { NewEstimateChoices } from '../features/library/ui/NewEstimateChoices';
import { HomeSizeChoices } from '../features/plan/ui/HomeSizeChoices';
import { callbackConflicts } from '../features/consultation/services/conflict-label';
import { callbackForm } from '../features/consultation/ui/CallbackForm';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { phoneDemo } from '../features/consultation/ui/handoff';
import { pauseSheet } from './ui/EstimateTools';
// Presentation only. flow owns history, focus and application of the answer.
function unitSheet(data, index) {
  const stop = data['site' + index]?.name || data['a' + index];
  return {
    body: (
      <>
        {stop && <p className="unit-stop sg:mb-2 sg:text-note sg:text-muted">{textValue(stop)}</p>}
        <UnitAddressField
          labelMode="panel"
          data={data}
          i={index}
          attributes={{
            id: 'unitDetail',
          }}
        />
      </>
    ),
    footer: go('저장', 'saveUnit'),
  };
}
function planAnswerSheet({data, onApply}, choices: React.ReactNode) {
  return {body: <PlanSelectionContext.Provider value={answer => {
    if (applyPlanAnswer(data, answer)) onApply();
  }}>{choices}</PlanSelectionContext.Provider>};
}
import { LooseBreakdownForm } from '../features/inventory/ui/LooseBreakdown';

function tripSheet(field: TripTextField) {
  return {
    render: ({ data }) => ({
      title: tripEntry(data, field).label,
      body: <TripTextReply editing estimate={data} field={field} />,
    }),
  };
}

const estimateSheets = {
  looseBreakdown: {
    title: '잔짐 나눠 세기',
    render: ({ data, onBreakdown }) => ({
      body: <LooseBreakdownForm detail={data.looseBreakdown} onApply={onBreakdown} />,
      footer: <Button variant="primary" type="submit" form="countLooseItems" className="sg:w-full">적용</Button>,
    }),
  },
  newEstimate: {
    title: '새 견적 만들기',
    render: () => ({ body: <NewEstimateChoices hasPhotos={customerPhotos.hasPictures} /> }),
  },
  accountContact: {
    title: '계정 로그인',
    render: ({onSignedIn}) => ({
      body: <AccountContactSheet account={entryAccount} onSignedIn={onSignedIn} />,
    }),
  },
  kitchen: {
    title: '주방 짐·옷 포장',
    render: context => planAnswerSheet(context, <KitchenChoices data={context.data} />),
  },
  vanScope: {
    title: '짐 운반 방식',
    render: context => planAnswerSheet(context, <VanChoices scope={vanScopeView(context.data)} />),
  },
  size: {
    title: '집 크기',
    render: ({data}) => ({
      body: <HomeSizeChoices estimate={data} />,
    }),
  },
  manualAddress: {
    title: '주소 입력',
    render: (context) => ({
      body: <ManualAddressInput initial={textValue(context.manualText ?? context.data.addressDraft?.[context.index])} />,
      footer: go('완료', 'useManual'),
    }),
  },
  search: {
    title: '주소 찾기',
    render: (context) => ({
      body: (
        <>
          <iframe
            className="lookup-pending sg:block sg:[&.lookup-pending]:hidden sg:[&.lookup-unavailable]:hidden sg:h-[min(48dvh,390px)] sg:w-full sg:border-0"
            title="주소 찾기"
            src={(location.protocol === 'file:' ? 'http://127.0.0.1:48761' : '') + '/search.html#edit'}
          />
          <p className="address-offline sg:mb-2 sg:empty:hidden sg:text-note sg:text-muted" role="status" />
          <details open={context.manualText !== undefined}>
            <DisclosureSummary>주소 직접 입력</DisclosureSummary>
            <ManualAddressInput initial={textValue(context.manualText ?? context.data.addressDraft?.[context.index])} />
          </details>
        </>
      ),
      footer: go('주소 사용', 'direct'),
    }),
  },
  block: {
    title: '건물 동 선택',
    render: ({ data, index }) => ({
      body: (
        <>
          {data['block' + index] ? (
            <p className="sg:mb-3 sg:text-note sg:text-muted">동을 바꾸면 호수·층수·운반 방법이 지워져요.</p>
          ) : (
            ''
          )}
          <label className={fieldLabel}>
            건물 동
            <TextInput
              id="block"
              placeholder="예) 101동, A동"
              defaultValue={textValue(data['block' + index])}
            />
            <FeedbackSlot />
          </label>
        </>
      ),
      footer: (
        <>
          {go('선택', 'setBlock')}
          {link('unknownBlock', '동이 없거나 몰라요')}
        </>
      ),
    }),
  },
  ride: { title:'트럭 동승 여부', render: ({data}) => ({body:<RideReply estimate={data} />}) },
  ...Object.fromEntries(scheduleReplies.map(({ field }) => [field, tripSheet(field)])),
  unit0: {
    title: '출발지 상세주소',
    render: ({ data }) => unitSheet(data, 0),
  },
  unit1: {
    title: '도착지 상세주소',
    render: ({ data }) => unitSheet(data, 1),
  },
  call: {
    title: '전화 상담 요청',
    render: ({ data }) => {
      const { session } = consultationDraft;
      const conflicts = callbackConflicts(session, data);
      return {
        body: callbackForm(session, conflicts, customerPhotoSession),
        headerAction: !conflicts.length && <Button type="button" variant="text" data-act="dial">직접 걸기</Button>,
        footer: conflicts.length ? '' : go('전화 상담 요청하기', 'request'),
      };
    },
  },
  dial: {
    title: '전화 상담 체험',
    render: () => phoneDemo(dialSummary(handoffSource())),
  },
  exit: {
    title: '잠시 나가시겠어요?',
    render: pauseSheet,
  },
};
export { estimateSheets };
