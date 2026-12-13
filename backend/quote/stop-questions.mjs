import schema from './estimate-fields.json' with { type: 'json' };
import { canOfferHelp, customerHelpers, helpAvailable, homeCarry } from './plan.mjs';

// One question can be asked at either stop. Its applicability is evaluated
// against the working estimate, including unsaved staff corrections.
const questions = {
  helpers: {
    allowClear: true,
    undecided: ['미정', helpAvailable],
    // In a two-stop van answer the number can still be pending, even
    // when we no longer need an individual carrying question.
    review(data, index) {
      const value = customerHelpers(data, index);
      if (value === helpAvailable) return { subject: 'helperCount', status: 'unknown' };
      if (value === '미정') return { subject: 'helpers', status: 'unknown' };
      if (homeCarry(data) && !value) return { subject: 'helpers', status: 'missing' };
    },
    applies(data, index, intent) {
      // A stop can be undecided while a van's two-stop help choice
      // still needs a headcount. Editing it must not require an equipment choice.
      if (intent === 'edit' && homeCarry(data)) return true;
      return canOfferHelp(data) && !(index === 1 && data.pending) && data['way' + index] !== '상담 후 결정';
    },
    // A van can collect both answers together when the service is selected.
    // That answer remains valid even before a street or equipment is known.
    retain(data, index, draft) {
      // Switching service can temporarily hide an older helper response.
      return draft || Boolean(customerHelpers(data, index));
    },
  },
};

// The schema owns accepted answers and the order in which we ask.
// Fail at the contract boundary if a field has no question or vice versa.
const fields = Object.freeze(Object.keys(schema.stopChoices));
for (const field of new Set([...fields, ...Object.keys(questions)])) {
  const values = schema.stopChoices[field];
  const rule = questions[field];
  if (
    !Array.isArray(schema.stop.text[field]) ||
    typeof rule?.applies !== 'function' ||
    !Array.isArray(values) ||
    !values.length ||
    values.some((value) => typeof value !== 'string' || !value.trim() || value !== value.trim()) ||
    new Set(values).size !== values.length ||
    rule.undecided?.some((value) => !values.includes(value))
  )
    throw new Error('Invalid stop question: ' + field);
}

function options(field) {
  return [...schema.stopChoices[field]];
}

function undecided(field, value) {
  return Boolean(questions[field].undecided?.includes(value));
}

function review(data, index, field) {
  if (!available(data, index, field, 'edit')) return;
  const rule = questions[field];
  if (rule.review) return rule.review(data, index);
  const value = answer(data, index, field);
  if (!value) return { subject: field, status: 'missing' };
  if (undecided(field, value)) return { subject: field, status: 'unknown' };
}

function available(data, index, field, intent = 'ask') {
  return (
    (index === 0 || index === 1) &&
    Object.hasOwn(questions, field) &&
    questions[field].applies(data, index, intent)
  );
}

function answer(data, index, field) {
  if (!available(data, index, field, 'edit')) return;
  const value = data[field + index];
  if (schema.stopChoices[field].includes(value)) return value;
}

function choose(data, { index, field, value, intent }) {
  if (!available(data, index, field, intent) || typeof value !== 'string') return false;
  const selected = value.trim();
  // The older compact control has an explicit unselected option.
  const clears = !selected && questions[field].allowClear;
  if (!clears && !schema.stopChoices[field].includes(selected)) return false;
  data[field + index] = selected;
  reconcileStopDraft(data, index);
  return true;
}

function next(data, index, after) {
  const start = after == null ? 0 : fields.indexOf(after) + 1;
  return fields
    .slice(start)
    .find((field) => available(data, index, field) && answer(data, index, field) === undefined);
}

// A UI filter alone would leave stale answers in saved/worker records.
// The worker tracks removals separately from its private input values.
export function discardInactiveChoices(data, index, remove, draft = false) {
  for (const field of fields) {
    const rule = questions[field];
    const keep = rule.retain ? rule.retain(data, index, draft) : available(data, index, field, 'edit');
    if (!keep) remove(field + index);
  }
}

export function reconcileStopDraft(data, index) {
  discardInactiveChoices(
    data,
    index,
    (key) => {
      delete data[key];
    },
    true,
  );
}

export const stopChoices = Object.freeze({ fields, available, answer, choose, next, options, undecided, review });
