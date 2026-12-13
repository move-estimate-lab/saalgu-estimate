import reviewFields from './review-fields.json' with { type: 'json' };
import fields from './intake-fields.json' with { type: 'json' };

export const staffStatuses = Object.freeze(fields.statuses);
export const summaryPlanFields = Object.freeze(fields.summaryPlan);
export const contactFields = Object.freeze(fields.contact);

export const previousReviewLists = Object.freeze(Object.fromEntries(
  Object.entries(reviewFields.item).filter(([, rule]) => rule.previousList)
    .map(([subject, rule]) => [subject, rule.previousList]),
));
