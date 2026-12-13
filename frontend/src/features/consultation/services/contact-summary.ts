import type { ReviewSubject } from '@move-estimate-lab/quote-domain/intake';
import type { followUpSummary } from './customer-questions';

type ContactTask = { subject: ReviewSubject; discussion: string };
type ContactContext = {
  tasks: readonly ContactTask[];
  handoff: ReturnType<typeof followUpSummary>['handoff'];
};

// The detailed checklist may contain an address, a long item description or
// the customer's own memo. The contact preview names only the open question.
const topics: Partial<Record<ReviewSubject, string>> = {
  manualAddress: '입력한 주소',
  directoryAddress: '건물 주소',
  stairs: '계단 이용 비용',
  equipmentAccess: '장비 이용 비용',
  building: '건물 운반 조건',
  dispatch: '배차 가능 여부',
  distance: '이동 거리와 비용',
  handling: '추가 운반비',
  helpCost: '운반 인원과 비용',
  labor: '운반 인원과 비용',
  workNeeded: '필요한 작업',
  workCost: '요청한 작업 비용',
  installation: '가전 설치 비용',
  ride: '트럭 동승 여부',
  rideAvailability: '트럭 동승 가능 여부',
  volumeReview: '짐의 양',
  packingCost: '포장 비용',
  storageScope: '포장 범위',
  legacyStorage: '보관 여부',
  helpers: '함께 짐을 들 사람',
  helperCount: '함께 짐을 들 인원',
  inventory: '짐',
  kitchen: '주방 짐과 옷 포장',
  work: '필요한 작업',
  handoff: '짐을 주고받을 곳',
  packedCount: '포장한 박스 수',
  plannedCount: '포장할 박스 수',
  boxCount: '박스 수',
  looseItems: '잔짐',
};

function contactTopics(tasks: readonly ContactTask[]) {
  const bothStops = tasks.filter(({ subject }) => subject === 'address' || subject === 'street').length === 2;
  return new Set(tasks.map(({ subject, discussion }) => {
    if (bothStops && (subject === 'address' || subject === 'street')) return '주소';
    return topics[subject] ?? discussion;
  }));
}

function endsInConsonant(noun: string) {
  const letter = noun.charCodeAt(noun.length - 1);
  return letter >= 0xac00 && letter <= 0xd7a3 && (letter - 0xac00) % 28 !== 0;
}

function decideTransport(label: string) {
  return label + '은 상담 때 정해요';
}

function contactSummary({ tasks, handoff }: ContactContext) {
  if (handoff.method) return decideTransport(handoff.method);
  const [first, second] = contactTopics(tasks);
  const main = first || (handoff.subject && (topics[handoff.subject] ?? '세부 조건'));
  if (!main) return '';
  // A long individual topic is clearer than two wrapped lines of noun phrases.
  const pair = second && main.length + second.length <= 12;
  const topic = pair ? main + (endsInConsonant(main) ? '과 ' : '와 ') + second : main;
  return topic + (endsInConsonant(topic) ? '은' : '는') + ' 상담 때 확인해요';
}

export function consultationPreview(context: ContactContext) {
  const { restriction } = context.handoff;
  return {
    contact: contactSummary(context),
    decision: context.tasks.length && restriction ? decideTransport(restriction) : restriction,
  };
}
