import { tripText } from '../entities/schedule/model/requested-time';
import type { ReactNode } from 'react';
import { stopForStage } from '../features/navigation/model/stages';
import { pageHistory } from '../features/navigation/model/history-state';
import { currentStopView, reusableStreet } from '../features/address/current-phase';
import { place, UnitAnswer } from '../features/address/ui/AddressQuestion';
import { d } from '../features/estimate/model/draft';
import { onVanStep } from '../features/navigation/van-navigation';
import { LooseItemsReply } from '../features/inventory/ui/LooseItemsReply';
import type { QuestionView } from '../features/conversation/adapter/question-view';
import { StopChoiceOptions } from '../features/address/ui/StopChoiceOptions';
import { StopNoteReply } from '../features/address/ui/StopChatAnswers';
import { ChatPrompt, ChatReplies, QuestionThread } from '../features/conversation/ui/QuestionThread';
import { ChatStreet } from '../features/address/ui/ChatStreet';
import { WorkReply } from '../features/inventory/ui/WorkReply';
import { PackingFollowup } from '../features/inventory/ui/PackingFollowup';
import { InventoryTurn } from '../features/inventory/ui/InventoryTurn';
import { VanScope } from '../features/plan/ui/VanScope';
import { vanScopeView } from '../features/plan/van-plan';
import { MoveDateField } from '../features/plan/ui/ScheduleFields';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { TripTextReply } from '../features/plan/ui/TripReply';
import { RideReply } from '../features/plan/ui/RideReply';
import { StorageDateTurn } from '../features/plan/ui/StorageDateTurn';
import { save } from './persist-estimate';
import { rememberReply, rememberReturn, rememberStreetDraft } from './chat-draft';
import { questionFlow } from '../features/navigation/model/question-flow';

export function chatEstimateQuestion(thread: QuestionView, screen: () => ReactNode) {
  const id = thread.current.id;
  const van = onVanStep();
  const index = stopForStage(questionFlow.step);
  const visit = pageHistory.pages[pageHistory.id];
  let choices: ReactNode;
  if (index !== undefined && id === 'address' + index) {
    choices = (
      <ChatStreet
        key={pageHistory.id}
        address={{ index, saved: reusableStreet(index), draft: visit?.chatStreet }}
        onDraft={(value) => rememberStreetDraft(index, value)}
      />
    );
  }
  else if (van && index !== undefined && id === 'unit'+index)
    choices = <UnitAnswer stop={currentStopView(index)} surface="chat" />;
  else if (van && id === 'scope') choices = <VanScope scope={vanScopeView(d)} />;
  else if (van && id === 'schedule' && vehicleOnly(d) && !hasStorage(d))
    choices = <section className="trip-date" id="dateQuestion"><MoveDateField data={d} surface="chat" /></section>;
  else if (thread.current.choice) choices = <StopChoiceOptions choice={thread.current.choice} />;
  else if (index !== undefined && id === 'note'+index) choices = <StopNoteReply index={index} key={pageHistory.id} initialValue={visit?.chatNote ?? d[`n${index}`] ?? ''}
    onDraft={value => rememberReply('chatNote', value)} />;
  else if (index !== undefined && (id === 'floor'+index || id === 'carry'+index || (id === 'unit'+index && !van)))
    choices = place(currentStopView(index), 'chat');
  else if (id === 'storeDate' || id === 'pickupDate') choices = <StorageDateTurn estimate={d} pickup={id === 'pickupDate'} />;
  else if (tripText.isField(id)) choices = <TripTextReply key={pageHistory.id + '-' + id} field={id}
    estimate={d} draft={visit?.chatText} onDraft={value => rememberReply('chatText', value)} />;
  else if (id === 'ride') choices = <RideReply estimate={d} />;
  else if (id === 'cargo') choices = <InventoryTurn estimate={d} />;
  else if (thread.work) choices = <WorkReply prompt={thread.work} />;
  else if (id === 'largeItemStatus') choices = <PackingFollowup estimate={d} />;
  else if (id === 'looseItemStatus') choices = <LooseItemsReply estimate={d} onChange={save} />;
  else choices = screen();
  return (
    <QuestionThread thread={thread} onEdit={rememberReturn}>
      <ChatPrompt turn={thread.current} />
      <ChatReplies>{choices}</ChatReplies>
    </QuestionThread>
  );
}
