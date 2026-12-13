const home = { pack: /^포장부터/, semi: /^포장과 운반/, normal: /^운반만/, later: /^아직 모르겠/ };
const defer = /^아직 미정/;
const streetLater = /^나중에 입력/;
const askLater = /^나중에 정|^견적 보기/;
const desk = /^책상$/;
const looseNone = /^없어요$/;
const confirm = /^큰 짐은 이게 전부/;
const vehicle = /^차량만/,
  help = /^기사님과 함께/,
  crew = /^집 안까지/;
const types = { pack: /포장이사/, semi: /반포장이사/, normal: /일반이사/ };

async function house(a, mode = 'pack', size = /^11~20평/) {
  await a.hit('size', size);
  await a.hit('service', home[mode]);
}
async function routesLater(a) {
  await a.hit('origin', streetLater);
  await a.hit('destination', streetLater);
}
async function skipToCargo(a, mode = 'pack') {
  await house(a, mode);
  await a.hit('schedule', defer);
  await routesLater(a);
}
async function van(a, rate) {
  await a.hit('van', /^용달/);
  await routesLater(a);
  await a.hit('carry', rate);
}
async function vanEnd(a, time, ride) {
  await a.hit('date', /^아직 미정이에요/);

  if (time) await a.input('time', /예\).*시/, time);
  else await a.hit('time', defer);
  await a.hit('ride', ride || defer);
}
async function unknownItem(a, label) {
  const visible = await a.record('inventoryEntry');
  if (visible.controls.some((c) => /^짐 추가/.test(c.text))) await a.hit('openItems', /^짐 추가/);
  await a.hit('pick', label);
  await a.hit('unsure', /잘 모르겠어요/);
  const next = await a.record('item');
  if (next.controls.some((c) => c.text === '담기')) await a.hit('add', /^담기$/);
}

async function boxes(a, amount) {
  await a.hit('largeNone', /^큰 짐은 없어요/);
  if (amount === 'unknown') await a.hit('looseUnknown', /수량은 몰라요/);
  else if (amount === 'later') await a.hit('looseLater', /나중에 확인할게요/, false, /잔짐|박스/);
  else await a.input('looseQuantity', /예상 수량/, String(amount));
}
async function confirmPacking(a, later = false) {
  await a.hit('confirmed', /담기 완료$/);
  const view = await a.record('largeQuestion');
  if (view.controls.some((c) => confirm.test(c.text))) await a.hit('largeConfirm', confirm);
  const next = await a.record('packingOnly');
  if (next.controls.some((c) => /^작업할 짐/.test(c.text))) await a.hit('workLater', /^잘 모르겠어요/);
  await a.hit('looseConfirm', later ? /수량은 몰라요/ : looseNone);
}

async function location(a, side, unit) {
  await a.input(side, /동네나 주소/, side === 'from' ? '서울 마포구 월드컵로 120' : '서울 서대문구 연희로 48');
  if (unit) await a.input(side + 'Unit', /예\) 101동/, unit);
  else await a.hit(side + 'Skip', /건너뛰기/);
}

module.exports = {
  home,
  defer,
  streetLater,
  askLater,
  desk,
  looseNone,
  confirm,
  vehicle,
  help,
  crew,
  types,
  house,
  routesLater,
  skipToCargo,
  van,
  vanEnd,
  unknownItem,
  boxes,
  confirmPacking,
  location,
};
