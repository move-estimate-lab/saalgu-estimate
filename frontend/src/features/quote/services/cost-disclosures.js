import { tariffText } from '../../../entities/quote/model/tariff-text';
import { band, carryMethods, kitchenPackingFee, money, names, tariff, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';

const missingLabels = new Map([
  ['확정된 보관 일수', '보관 기간이나 두 날짜를 입력하면 보관료가 포함돼요'],
  ['자유 입력과 추가 요청의 별도 비용', '메모에 적은 짐과 추가 요청 비용 제외'],
]);

export function missingCostLabels(quote) {
  const items = [...quote.missing];
  const methods = names.map(carryMethods.pendingLabel);
  if (methods.every((label) => items.includes(label))) {
    items[items.indexOf(methods[0])] = carryMethods.pendingLabel(names.join('·'));
    items.splice(items.indexOf(methods[1]), 1);
  }
  return items.map(value => missingLabels.get(value) ?? value);
}

const rules = [
  [
    '기본료',
    '평수와 짐 양 중 더 큰 차량이 필요한 쪽을 기준으로 잡아요. 기본료에 최대 ' + tariff.baseMarginPercent + '%를 더해 만 원 단위로 올림해요.',
  ],
  ['짐', '큰 짐은 품목별 비용이 붙어요. 메모에만 적은 짐과 추가 요청 비용은 빠져 있어요.'],
  ['거리', tariffText.distance.limit + '를 넘으면 ' + tariffText.distance.step + '을 더해요.'],
  ['날짜', '주말은 ' + money(tariff.date.weekend) + ', 매월 ' + tariff.date.lateMonthDay +
    '일부터는 ' + money(tariff.date.lateMonth) + '이 추가돼요. 겹치면 둘 다 더해요.'],
  ['운반', tariffText.carry],
  ['포장', '주방 짐과 옷을 전담할 인력은 ' + band(kitchenPackingFee) + '이 추가돼요.'],
  ['보관', tariffText.storage.nightly + '이에요. 기간만 적으면 하루를 1박, 한 달을 ' + tariff.storage.monthNights + '박으로 잡아요.'],
];

export function applicableCostRules(data) {
  return rules.filter(
    ([key]) =>
      !data ||
      ((key !== '보관' || hasStorage(data)) &&
        (key !== '포장' || (hasStorage(data) ? data.storagePacking : data.type) === '포장이사') &&
        (key !== '운반' || !vehicleOnly(data))),
  );
}
