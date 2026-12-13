const instructions: Readonly<Record<string, string>> = {
  세탁기: '문 안쪽이나 본체 옆면의 라벨에서 세탁 용량(kg)을 확인해 보세요.',
  건조기: '문 안쪽이나 옆면 라벨에서 건조 용량(kg)을 확인해 보세요.',
  냉장고: '문 안쪽 라벨에서 용량(L)을 보고, 앞면의 문 개수도 세어 보세요.',
  에어컨: '벽걸이·스탠드·천장형 중 어떤 형태인지 보고, 실내기 옆면의 모델명을 확인해 보세요.',
  TV: '뒷면 라벨이나 구매 내역에서 화면 크기(인치)를 확인해 보세요.',
  침대: '매트리스 옆면의 사이즈 표시와 프레임 종류를 확인해 보세요.',
  소파: '몇 명이 앉는지, 긴 의자 부분이 따로 떨어지는지 확인해 보세요.',
  책상: '상판의 왼쪽 끝부터 오른쪽 끝까지 가로 길이를 재 보세요.',
  옷장: '문 개수를 세고, 벽에 고정된 붙박이장인지 확인해 보세요.',
};
export function specificationTip(name: string) {
  return instructions[name] || '제품 라벨이나 구매 내역에서 모델명과 크기를 확인해 보세요.';
}

export function kindTip(name: string) {
  if (name === '세탁기') return '앞쪽 문을 열면 드럼, 위쪽 뚜껑을 열면 통돌이예요.';
  if (name === '냉장고') return '문이 좌우로 나뉘는지, 위아래로 나뉘는지 확인해 보세요.';
  if (name === '침대') return '일반 프레임인지, 서랍이 달린 수납형인지 확인해 보세요.';
  if (name === '책상') return '높이 조절 장치나 책장이 붙어 있는지 확인해 보세요.';
  return '제품의 생김새나 모델명으로 종류를 확인해 보세요.';
}

const measurements: Readonly<Record<string, string>> = {
  세탁기: '문 안쪽 용량 표시',
  건조기: '문 안쪽 용량 표시',
  냉장고: '문 안쪽 용량 표시',
  에어컨: '실내기 옆 모델명',
  TV: '뒷면 크기 표시',
  침대: '매트리스 옆면 표시',
  책상: '상판 가로 길이',
  소파: '앉을 수 있는 인원',
  옷장: '문 개수',
};

export function inspectionCue(name: string, kindOnly: boolean) {
  if (kindOnly) {
    if (name === '세탁기') return '앞문인지 윗뚜껑인지 확인';
    if (name === '냉장고') return '문이 열리는 방향 확인';
    return '모양이나 모델명 확인';
  }
  return (measurements[name] || '모델명과 크기') + ' 확인';
}
