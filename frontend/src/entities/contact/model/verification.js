import { phoneOK, phoneHint } from './phone';
function contactAuthNotice(data) {
  if (data.authReset) return '연락처 정보가 바뀌어 인증 없이 진행해요.';
  return data.demoVerified ? authText(data) + ' 완료' : '';
}

function authText(data) {
  return data.demoVerified
    ? data.verification === 'sms'
      ? '문자 방식 선택'
      : '카카오 방식 선택'
    : '인증 없이 신청';
}

export { contactAuthNotice, authText };

export function changeContactValue(data, field, value) {
  if (field === 'name') delete data.nameFromAccount;
  if (field === 'phone') delete data.phoneFromAccount;
  data[field] = value.trim();
  if (!data.demoVerified) return false;
  data.verification = 'none';
  data.authReset = true;
  data.demoVerified = false;
  return true;
}
export function verificationIssue(data, code) {
  if (!phoneOK(data)) return { field: 'phone', message: phoneHint };
  if (data.verification === 'sms' && code !== '1234')
    return { field: 'code', message: '인증번호를 확인해 주세요.' };
  return null;
}
