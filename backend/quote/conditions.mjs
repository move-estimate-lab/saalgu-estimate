export const names = ['출발지', '도착지'];

export const unknown = '잘 모르겠어요';

export const norm = v => (v || '').replace(/\s/g, '');

export const floorUnknown = v => /^(모름|몰라요|모르겠어요|잘모르겠어요|미정|미확인|모릅니다|모른다|확인필요|아직모름|모르겠음|\?+)$/i.test(norm(v));

// A half landing (2.5층), a semi-basement (반지하) and an old label
// without a numeric height (옥탑) are three different answers.
const numbered = /^(지하|지상|B|-)?([1-9]\d{0,2})(\.5)?층?$/i;
const unnumbered = new Set(['반지하', '옥탑방', '옥탑', '지층', '단층']);

export const floorValid = v => {
  const text = norm(v);
  return numbered.test(text) || unnumbered.has(text);
};

export const groundCarry = '계단 없이 운반';

export function floorInfo(value) {
  const text = norm(value);
  const match = numbered.exec(text);
  if (match) return {
    kind: /^(지하|B|-)$/i.test(match[1] || '') ? '지하층' : '지상층',
    level: Number(match[2]) + (match[3] ? 0.5 : 0),
  };
  if (text === '반지하') return { kind: '반지하', level: null };
  return { kind: unnumbered.has(text) ? '지상층' : '미정', level: null };
}

function label(value) {
  return numbered.test(norm(value)) && !norm(value).endsWith('층') ? value + '층' : value || '';
}

export const floorLevel = { label };

export function isGroundFloor(data, index) {
  const info = floorInfo(data['f' + index]);
  return info.kind === '지상층' && info.level === 1;
}
