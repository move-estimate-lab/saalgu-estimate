export function itemPanelAction({ inCall, comparing, recommendation, answering = false, work = false }) {
  if (work) return { command: 'confirmItems', label: '작업 선택 완료' };
  if (answering) return { command: 'confirmItems', label: '짐 담기 완료', answering: true };
  const label = inCall
    ? '전화 요청에 반영하기'
    : comparing
      ? '반영하고 다시 비교하기'
      : recommendation
        ? '추천 금액 다시 보기'
        : '목록 반영하기';
  return { command: 'confirmItems', label };
}

export function itemActionView(action, { working, quantity, valid, hasMemo }) {
  if (working) return { command: 'cancelPhoto', label: '사진 분석 건너뛰기', disabled: false };
  return {
    command: action.command,
    label: action.answering && quantity && valid ? quantity + '개 담기 완료' : action.label,
    disabled: Boolean(action.answering && !quantity && !hasMemo),
  };
}
