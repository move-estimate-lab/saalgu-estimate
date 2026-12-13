const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function quoteDate(time = new Date()) {
  return formatter.format(time);
}

// Use an explicit empty lower bound when validating an already recorded calendar day.
export function dateValid(value, earliest = quoteDate()) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= earliest &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

export function writeMoveDate(record, day, deferred = false, period = '') {
  const timing = period.trim();
  if (day && record.period) record.calendarPeriodDraft = record.period;
  if (!day) delete record.calendarPeriodDraft;
  record.date = day;
  record.dateDeferred = !day && (deferred || Boolean(timing));
  if (!day && timing) record.period = timing;
  else delete record.period;
  delete record.later;
}

export function writePickupDate(record, day, deferred = false) {
  record.pickupDate = day;
  record.pickupDeferred = !day && deferred;
}
