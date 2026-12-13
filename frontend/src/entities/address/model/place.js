import { norm, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { addressKeys, clearPlace, hasCarryAnswer, refreshChanges, replaceStreet } from '@move-estimate-lab/quote-domain/estimate-record';
import { hasFloor, inferUnitFloor } from './floor';
import { applyBuildingRecord, updateOrigin } from './building-records';
import { originDeferred } from './address-labels';

function blockName(value) {
  const label = (value || '').trim();
  return /^\d+$/.test(label) ? label + '동' : label;
}

function deferOrigin(data) {
  if (data.a0)
    data.savedOrigin = Object.fromEntries(
      addressKeys(data)
        .map((key) => key + '0')
        .filter((key) => key in data)
        .map((key) => [key, data[key]]),
    );
  clearPlace(data, 0);
  delete data.addressDraft?.[0];
  data.originPending = true;
}

function toggleDestination(d) {
  delete d.quickPending;
  if (d.pending) {
    d.area = d.a1 || '';
    d.addressDraft ??= {};
    d.addressDraft[1] = d.area;
    clearPlace(d, 1);
    Object.assign(d, d.savedDestination || {});
    delete d.savedDestination;
    d.pending = false;
  } else {
    d.savedDestination = Object.fromEntries(
      addressKeys(d)
        .map((k) => k + '1')
        .filter((k) => k in d)
        .map((k) => [k, d[k]]),
    );
    clearPlace(d, 1);
    d.pending = true;
    d.area = d.addressDraft?.[1] ?? d.area ?? '';
    d.a1 = d.area;
  }
}

const complete = (d, i) =>
  !!(
    (!i && originDeferred(d)) ||
    (i && d.pending) ||
    (d['a' + i] &&
      (vehicleOnly(d) ||
        (hasFloor(d, i) &&
          hasCarryAnswer(d, i) &&
          !d['check' + i])))
  );

function setAddress(data, index, value, verified, site) {
  if (replaceStreet(data, index, value, verified, site)) applyBuildingRecord(data, index);
}

function setBlock(data, index, value, uncertain = false) {
  const block = blockName(value);
  if (norm(block) === norm(data['block' + index]) && !!data['blockUnknown' + index] === uncertain)
    return;
  // Adding a missing building number completes the same address. Only a
  // change away from a known building invalidates its floor and conditions.
  if (data['block' + index] && norm(block) !== norm(data['block' + index])) {
    const keep = ['a', 'region', 'site', 'verified'];
    for (const key of addressKeys(data)) if (!keep.includes(key)) delete data[key + index];
  }
  data['block' + index] = block;
  data['blockUnknown' + index] = uncertain;
  applyBuildingRecord(data, index);
}

// A unit correction at the same street address keeps customer-entered floor and carrying choices.
function amendUnitBlock(data, index, value) {
  const block = blockName(value);
  if (block === (data['block' + index] || '')) return;
  const evidence = data['evidence' + index] || {};
  for (const field of ['lift', 'use']) {
    if (evidence[field] === 'building') {
      delete data[field + index];
      delete evidence[field];
    }
  }
  data['block' + index] = block;
  delete data['blockUnknown' + index];
  updateOrigin(data, index);
  applyBuildingRecord(data, index);
}

const unitAddress = {
  text(data, index) {
    return [data['block' + index], data['detail' + index]].filter(Boolean).join(' ');
  },
  update(data, index, value) {
    const text = value.trim();
    const previous = data['block' + index];
    // Retain previously recorded building names. For new text, only split an
    // explicit leading block identifier; other wording remains in the detail.
    const known =
      previous && text.startsWith(previous) && /^(?:$|[\s,·])/.test(text.slice(previous.length));
    const prefix = known
      ? previous
      : text.match(
          /^(?:제?\d+(?:-\d+)?|[A-Za-z]|[가나다라마바사아자차카타파하])동(?=$|[\s,·]|\d+호)/u,
        )?.[0];
    amendUnitBlock(data, index, prefix || '');
    data['detail' + index] = prefix ? text.slice(prefix.length).replace(/^[\s,·]+/u, '') : text;
  },
};

function suggestUnitFloor(data, index) {
  const changed = inferUnitFloor(data, index);
  if (changed) refreshChanges(data, index);
  return changed;
}

export { complete, deferOrigin, setAddress, setBlock, suggestUnitFloor, toggleDestination, unitAddress };
export { floor, hasFloor, floorFromUnit, numericFloorEntry } from './floor';
export { buildingRecords, complexName, hasHistory, originLabel, recordKey, sample } from './building-records';
export { address, addressHistory, addressParts, areaAddressStatus, locationName, locationParts, originDeferred, streetParts } from './address-labels';
export {
  answerCondition, canFinishFloorEdit, floorTransport,
  hasTransportMethod, liftDefaults, liftText, needsWay,
  transportChoices,
} from './transport';
