const required = [
  [
    'contact',
    '신청을 위한 개인정보 수집·이용',
    '상담·예약 신청에 필요한 이름, 연락처, 이사 정보를 사용해요. 입력한 정보는 30일간 보관해요.',
  ],
  [
    'partner',
    '이사 협력업체에 정보 제공',
    '제공 대상은 이사 협력업체이며, 제공 항목은 연락처와 이사 정보예요. 현재 신청서는 별도로 전송되지 않아요.',
  ],
] as const;
const optional = [
  ['affiliate', '제휴사 정보 공유', '제휴 서비스 안내를 위한 정보 공유 항목이에요.'],
  ['marketing', '마케팅·광고성 정보 수신', '행사와 혜택 안내를 받는 항목이에요.'],
] as const;

export const consentGroups = { required, optional };
export const consentItems = [...required, ...optional];
