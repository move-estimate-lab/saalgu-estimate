import type { EstimateForm } from '../../entities/estimate/model/form';
import { scheduleIssue } from '../../entities/schedule/services/schedule-validation';
import { checkContact } from '../../features/contact/controller/validate';
import { fieldIssue } from '../../features/shell/controller/field-feedback';
import { focusStorageDates } from '../../features/calendar/controller/storage-focus';

// The page and callback panel have different focus targets for the same error.
export function validateConsultationForm(draft: EstimateForm, call: boolean) {
  if (!checkContact(draft)) return false;
  const issue = scheduleIssue(draft);
  if (!issue) return true;
  if (call) fieldIssue('[data-act=callReview]', issue.message);
  else if (issue.field === 'pickupDate') focusStorageDates(document.querySelector('main'));
  else fieldIssue('#dateValue', issue.message);
  return false;
}
