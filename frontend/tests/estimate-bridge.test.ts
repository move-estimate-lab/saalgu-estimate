import { reviewRows } from '../src/features/staff/adapter/review-checks';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { priceEstimate, quoteConditions, truck } from '@move-estimate-lab/quote-domain';
import {
  dialConditions,
  estimateConditions,
  type EstimateConditions,
} from '@move-estimate-lab/quote-domain/estimate-record';
import { prepareIntake } from '../src/features/consultation/adapter/intake';
import { estimateChecks } from '../src/entities/estimate/services/follow-up';
import { readStaffDetail } from '../src/features/staff/adapter/responses';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';

const sampleContact = { name: '계약 테스트', phone: '01000000000', consents: { partner: true, contact: true } };
const project = (data: EstimateConditions) => {
  const contact = { call: true, time: new Date().toISOString(), pictures: [], attach: false };
  const { payload } = prepareIntake({ ...data, ...sampleContact }, contact);
  return { payload, dial: dialConditions(data), preview: quoteConditions(data) };
};

test.each([
  ['11~20평', '포장이사'],
  [truck, '일반이사'],
])('%s 희망 시각과 잔짐 응답의 상담 전송 범위를 보존한다', (size, packing) => {
  const data = {
    size,
    type: '보관이사',
    storagePacking: packing,
    date: '2099-04-01',
    pickupDate: '2099-04-03',
    pickupTime: '오전 8시',
    deliveryTime: '오후 4시',
    looseBreakdown: { packed: 0, toPack: 0 },
    n0: '정문으로 와 주세요',
  };
  const { dial, payload, preview } = project(data);
  expect(dial).toMatchObject({ pickupTime: data.pickupTime, deliveryTime: data.deliveryTime, n0: data.n0 });
  expect(JSON.stringify(preview)).not.toContain(data.n0);
  for (const field of ['name', 'phone', 'consents', 'photos', 'time', 'quote'])
    expect(dial).not.toHaveProperty(field);
  if (size === truck) expect(payload).not.toHaveProperty('looseBreakdown');
  else expect(payload).toMatchObject({ looseBreakdown: data.looseBreakdown, looseItemStatus: '없어요' });
});

// Optional paired-repository check. Only samples saved after completing visible-screen
// tasks are used. No form is submitted and the Python probe never opens a database.
const dirs = process.env.CONDITION_SAMPLES?.split(',');
if (dirs?.length)
  test('실화면 답변과 연락처 없는 상담 인계, 서버 사전 계산, 상담사 확인 목록이 일치한다', () => {
    const samples = dirs.flatMap((dir) =>
      readdirSync(dir)
        .filter((file) => file.endsWith('.conditions.json'))
        .sort()
        .map((file) => ({ file: join(dir, file), data: JSON.parse(readFileSync(join(dir, file), 'utf8')) })),
    );
    expect(samples.length).toBeGreaterThan(0);
    const projected = samples.map((item) => project(item.data));
    const processResult = spawnSync('python3', ['-B', '../backend/tests/compare-conditions.py'], {
      input: JSON.stringify(projected),
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
    expect(processResult.status, processResult.stderr).toBe(0);
    const returned = processResult.stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(returned).toHaveLength(samples.length);
    const problems = [];
    for (const [i, reply] of returned.entries()) {
      const { file, data } = samples[i],
        { dial, payload } = projected[i];
      try {
        expect(reply.failure).toBeUndefined();
        expect(reply.dial).toEqual(dial);
        expect(reply.quote).toEqual(reply.preview);
        expect(reply.dialQuote).toEqual(reply.preview);
        const { low, high } = priceEstimate(data);
        expect(reply.preview).toMatchObject({ low, high });
        const received = readStaffDetail({ ...reply.estimate, status: '대기', reviewed: [], quote: reply.quote })
          .estimate.current;
        expect(estimateConditions(received)).toEqual(estimateConditions(payload));
        const open = (draft: EstimateConditions) => estimateChecks(draft, { requestsShown: true });
        expect(open(received)).toEqual(open(payload));
        const pending = (draft: EstimateConditions) =>
          reviewRows(followUpChecklist(draft, [])).map((row) => row.id);
        expect(pending(received)).toEqual(pending(payload));
      } catch (error) {
        problems.push({ file, error: String(error).slice(0, 500) });
      }
    }
    console.log('합성 견적 대조', samples.length, '건, 불일치', problems.length, '건');
    expect(problems.slice(0, 10)).toEqual([]);
  }, 60000);
