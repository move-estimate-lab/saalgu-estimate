// Local regression tool. Compare two trusted checkouts without opening the
// intake service. The Cartesian product includes partial/legacy conditions
// that the current chat would not necessarily collect in the same order.
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
if (!process.argv[2]) throw Error('Usage: node tests/compare-tariffs.mjs <previous-backend-directory>');
const previous = realpathSync(process.argv[2]);
if (realpathSync(resolve(previous, 'quote')) === realpathSync(resolve(root, 'quote'))) {
  throw Error('Use a separate reference checkout.');
}

async function pricing(folder) {
  const load = name => import(pathToFileURL(resolve(folder, 'quote', name)).href);
  const { priceEstimate } = await load('index.mjs');
  const { prepareEstimate } = await load('prepare.mjs');
  const { applyBookingTariff } = await load('booking.mjs');
  return sample => {
    const input = structuredClone(sample);
    const quote = applyBookingTariff(prepareEstimate(input), priceEstimate(input));
    // Compare money, pending charges and fixed-price eligibility. New metadata
    // such as origin/destination keys need not exist on an older charge.
    const { low, high, fixedAmount, rangeOnly, pendingCosts, lines } = quote;
    return { low, high, fixedAmount, rangeOnly, pendingCosts,
      lines: lines.map(line => [line.low, line.high]) };
  };
}

const plans = [
  { type: '포장이사', staff: '필요해요' }, { type: '포장이사', staff: '필요 없어요' },
  { type: '반포장이사' }, { type: '일반이사' },
  { type: '보관이사', storagePacking: '포장이사', storageKitchen: '필요해요', storagePeriod: '2주' },
  { type: '보관이사', storagePacking: '반포장이사', storagePeriod: '한 달' },
  { type: '보관이사', storagePacking: '일반이사', pickupDate: '2030-02-02' },
  { type: '단순 운송' }, { type: '상담 후 결정' },
];
const stops = [
  { f0: '1', way0: '계단 없이 운반', f1: '2', way1: '계단' },
  { f0: '3', way0: '엘리베이터', f1: '5', way1: '사다리차' },
  { f0: '지하 2', way0: '계단', f1: '12', way1: '스카이차' },
  { way0: '사다리차', f1: '반지하', way1: '계단' },
  { way0: '스카이차', way1: '엘리베이터' },
  { way0: '계단', f0: '1', way1: '상담 후 결정' },
  { way0: '계단', f0: '4', way1: '계단', f1: '7', helpers0: '없음', helpers1: '2명' },
  {},
];
const cargo = [
  {},
  { inventory: [{ name: '의자', count: 3 }], largeItemStatus: '목록이 전부예요', looseItemStatus: '없어요' },
  { inventory: [{ name: '워시타워', count: 1 }, { name: '책상', count: 1, selfDisassembly: true }],
    looseBoxCount: 17, looseItemStatus: '있어요' },
  { inventory: [{ name: '세탁기', description: '워시타워', count: 1, install: true,
    disassemblyStatus: 'unsure' }] },
];
const sizes = ['잘 모르겠어요', '용달(작은 짐)', '10평 이하', '11~20평', '21~45평', '46평 이상'];
const days = [undefined, '2030-01-01', '2030-01-05', '2030-01-24', '2030-01-26'];

function* routes() {
  const a0 = '가상출발지', a1 = '가상도착지';
  for (const km of [undefined, 0, 10, 10.1, 20, 30.2]) {
    const address = { a0, a1 };
    if (km !== undefined) address.distance = { source: 'manual', km, from: a0, to: a1 };
    for (const stop of stops) yield { ...address, ...stop };
  }
}

function* samples() {
  for (const route of routes()) {
    for (const plan of plans) {
      for (const size of sizes) {
        for (const date of days) {
          for (const items of cargo) yield { size, ...plan, ...route, ...items, ...(date && { date }) };
        }
      }
    }
  }
}

const before = await pricing(previous);
const after = await pricing(root);
let total = 0, changed = 0, fixed = 0;
for (const input of samples()) {
  const oldQuote = before(input), newQuote = after(input);
  total++;
  if (oldQuote.fixedAmount != null) fixed++;
  if (!isDeepStrictEqual(oldQuote, newQuote)) {
    changed++;
    if (changed <= 2) console.error({ input, oldQuote, newQuote });
  }
}
console.log({ total, fixed, changed });
if (changed) process.exitCode = 1;
