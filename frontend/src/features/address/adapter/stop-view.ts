import { homeCarry, names, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { stopQuestion } from '../../../entities/address/services/stop-question';
import {
  buildingRecords,
  hasHistory,
  locationName,
  recordKey,
  streetParts,
} from '../../../entities/address/model/place';
import { canAskStopHelpers, carryDetailsTitle } from '../../../entities/address/model/transport-options';

import type { AddressDraft } from '../../../entities/address/model/address-answer';

type StopContext = Parameters<typeof stopQuestion>[0] & { estimate: AddressDraft };

export function stopView(context: StopContext, saved?: string) {
  const { estimate, index, edit, visit, vanStep } = context;
  const question = stopQuestion(context);
  const street = estimate[`a${index}`];
  const site = estimate[`site${index}`];
  const building =
    question === 'carry' && !estimate[`way${index}`] && hasHistory(estimate, index)
      ? buildingRecords.get(recordKey(estimate, index))
      : undefined;
  const concise = vanStep === 'loading' || vanStep === 'unloading';
  const vehicle = vehicleOnly(estimate);
  const destination = vehicle || vanStep === 'destination';
  const showRecent =
    visit?.placePhase !== 'search' && !edit && !vanStep && !vehicle && street && !(index && estimate.pending);
  const title =
    index === 0 ? '어디에서 출발하세요?' : destination ? '짐을 어디로 보낼까요?' : '어디로 이사하세요?';
  const save = '수정 저장하기';
  const review = '견적 미리 보기';
  return {
    estimate,
    index,
    question,
    unitCommand: vanStep === 'origin' || vanStep === 'destination' ? 'continueVanAddress' : 'showCarry',
    street: {
      title,
      saved,
      concise,
      showRecent,
      caption: streetParts(estimate, index).join(' · ') || '도로명이나 건물명으로 검색',
      short: names[index] + ' · ' + (site?.name || street),
      location: locationName(estimate, index) || '주소 검색 또는 직접 입력',
      action: street ? '변경' : '주소 찾기',
    },
    handoff: {
      showHeading: Boolean(index && !edit),
      next: edit ? save : index ? review : '운송 일정 선택하기',
    },
    deferred: {
      askBuilding: !destination,
      askHelp: homeCarry(estimate),
      next: edit ? save : vanStep === 'destination' ? '계속하기' : review,
    },
    carry: {
      building: building && (building.use === '가능해요' ? '엘리베이터 운반 가능' : '운반 방법 확인 필요'),
      showHistory: edit && !edit.transportOnly && question === 'carry',
      askHelp: canAskStopHelpers(estimate, index),
      title: carryDetailsTitle(estimate, index),
      next: edit ? save : concise ? '계속하기' : index ? review : '도착지 입력하기',
    },
  };
}
export type StopView = ReturnType<typeof stopView>;
