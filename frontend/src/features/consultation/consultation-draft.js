import { locationKeys } from '@move-estimate-lab/quote-domain/estimate-record';
// Related fields must move together: never attach a verification to a different
// number, or reuse building details after the address has changed.
const consultationFields = [
    [
      '방식',
      [
        'type',
        'serviceSource',
        'staff',
        'storagePacking',
        'storageKitchen',
        'storagePeriod',
        'pickupDate',
        'deliveryTime',
        'pickupDeferred',
        'serviceDrafts',
        'savedPickup',
      ],
    ],
    ['규모', ['size', 'savedCargo']],
    ['짐 목록', ['inventory', 'inventoryDeferred', 'largeItemStatus', 'looseItemStatus', 'looseBoxCount', 'looseBreakdown']],
    ['짐 메모', ['cargo']],
    ['일정', ['date', 'period', 'later', 'dateDeferred']],
    ['픽업 시간·동승', ['pickupTime', 'rideRequested', 'rideDeferred']],
    ...[0, 1].map((i) => [
      i ? '도착지' : '출발지',
      [
        ...locationKeys.map((k) => k + i),
        ...(i ? ['pending', 'area', 'savedDestination'] : ['originPending', 'savedOrigin']),
      ],
    ]),
    ['출발지 운반 도움', ['helpers0']],
    ['도착지 운반 도움', ['helpers1']],
    ['이름', ['name', 'nameFromAccount']],
    ['휴대폰', ['phone', 'phoneFromAccount', 'verification', 'demoVerified', 'authReset']],
    ['연락 시간', ['contactTime']],
    ['동의', ['consents']],
    ['요청 항목', ['requests']],
    ['요청 메모', ['requestNote']],
  ];
// A callback is an independent draft. Only offer compatible, missing contact fields.
function reusableContact(current, draft) {
  const saved = draft?.data;
  if (!saved) return {};
  if (current.name && saved.name && current.name !== saved.name) return {};
  if (
    current.phone &&
    saved.phone &&
    current.phone.replace(/\D/g, '') !== saved.phone.replace(/\D/g, '')
  )
    return {};
  return Object.fromEntries(
    ['name', 'phone', 'contactTime']
      .filter((key) => !current[key] && saved[key] && !saved[key + 'FromAccount'])
      .map((key) => [key, saved[key]]),
  );
}
function sameFields(left, right, keys) {
  return keys.every((k) => JSON.stringify(left[k]) === JSON.stringify(right[k]));
}
function copyFields(target, source, keys) {
  for (const key of keys) {
    if (Object.hasOwn(source, key)) target[key] = structuredClone(source[key]);
    else delete target[key];
  }
}
function resumeConsultation(current, previous) {
  const data = structuredClone(current),
    base = structuredClone(current),
    conflicts = [];
  if (previous)
    consultationFields.forEach(([, keys], index) => {
      if (sameFields(previous.data, previous.base, keys) || sameFields(previous.data, current, keys))
        return;
      copyFields(data, previous.data, keys);
      if (!sameFields(current, previous.base, keys)) {
        copyFields(base, previous.base, keys);
        conflicts.push(index);
      }
    });
  // Do not carry consent across a change of contact in the main estimate.
  if (previous && previous.data.phone !== data.phone) delete data.consents;
  const restored = !!previous && consultationFields.some(([, keys]) => !sameFields(data, current, keys));
  return {
    data,
    base,
    conflicts,
    restored,
  };
}
function resolveConsultation(draft, current, index, useCurrent) {
  if (!draft.conflicts.includes(index)) return;
  const keys = consultationFields[index][1];
  const oldPhone = draft.data.phone;
  if (useCurrent) copyFields(draft.data, current, keys);
  if (oldPhone !== draft.data.phone) {
    delete draft.data.consents;
    const consentIndex = consultationFields.findIndex(([, fields]) => fields.includes('consents'));
    copyFields(draft.base, current, ['consents']);
    draft.conflicts = draft.conflicts.filter((i) => i !== consentIndex);
  }
  copyFields(draft.base, current, keys);
  draft.conflicts = draft.conflicts.filter((i) => i !== index);
}
export { consultationFields, reusableContact, resumeConsultation, resolveConsultation };

export function resumeCallback(current, previous) {
  if (!previous) return resumeConsultation(current);
  const contact = {data: {...current}, base: {...current}};
  for (const key of ['name','nameFromAccount','phone','phoneFromAccount','contactTime','consents','demoVerified','verification','authReset','requests','requestNote']) {
    copyFields(contact.data, previous.data, [key]);
    copyFields(contact.base, previous.base, [key]);
  }
  return resumeConsultation(current, contact);
}
