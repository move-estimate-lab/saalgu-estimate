import { contactIssues } from './issues';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import {
  bookingMatches,
  reviewSubmitLabel,
  type ReviewContact,
} from '../../../entities/estimate/model/review-contact';

export function contactAction(data: EstimateForm, contact: ReviewContact, confirmedAmount?: number) {
  if (!bookingMatches(contact, confirmedAmount)) return { command: 'returnToQuote', label: '견적 다시 확인' };
  const issue = contactIssues(data)[0]?.field;
  if (issue === 'name') return { command: 'jumpContact', label: '이름 입력하기' };
  if (issue === 'phone')
    return { command: 'jumpContact', label: data.phone?.trim() ? '번호 고치기' : '번호 입력하기' };
  if (issue) return { command: 'reviewIssue', label: issue === 'consent' ? '필수 동의 확인' : '인증 확인' };
  return { command: 'next', label: reviewSubmitLabel(contact) };
}
