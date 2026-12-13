import { createInterface } from 'node:readline';
import { applyBookingTariff } from './quote/booking.mjs';
import { priceEstimate } from './quote/index.mjs';
import { quoteDate } from './quote/schedule.mjs';
import { prepareConditions } from './quote/prepare.mjs';
import { InvalidConditions, validateConditions } from './quote/validate.mjs';

for await (const line of createInterface({ input: process.stdin })) {
  try {
    const { conditions, edit, savedDates } = JSON.parse(line);
    validateConditions(conditions, savedDates);
    const { record, removed, values } = prepareConditions(conditions, edit);
    const quote = applyBookingTariff(record, priceEstimate(record));
    if (![quote.low, quote.high].every((v) => Number.isSafeInteger(v) && v >= 0))
      throw Error('invalid total');
    quote.quotedOn = quoteDate();
    process.stdout.write(JSON.stringify({ quote, removed, values }) + '\n');
  } catch (error) {
    // A crashed tariff must not be presented to a customer as invalid input.
    process.stdout.write(error instanceof InvalidConditions ? '{"invalid":true}\n' : '{"unavailable":true}\n');
  }
}
