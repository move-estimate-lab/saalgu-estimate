import { phoneHint, phoneOK } from '../../../entities/contact/model/phone';

import { requiredConsent } from './required-consent';

// Preserve this order to lead with the first unresolved contact requirement.
export function contactIssues(data) {
  const issues = [];
  if (!data.name?.trim()) issues.push({ field: 'name', message: '이름을 적어 주세요.' });
  if (!phoneOK(data)) issues.push({ field: 'phone', message: phoneHint });
  if (!requiredConsent.state(data.consents).checked) {
    issues.push({ field: 'consent', message: '수집·이용과 협력업체 제공 동의가 필요해요.' });
  }
  if (data.verification && data.verification !== 'none' && !data.demoVerified) {
    issues.push({
      field: data.verification === 'sms' ? 'code' : 'verification',
      message: '인증을 마치거나 건너뛰어 주세요.',
    });
  }
  return issues;
}
