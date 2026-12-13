import { floorUnknown, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { floor } from './floor';

function originDeferred(data) {
  return data.originPending === true && !data.a0;
}

function areaAddressStatus(data, index) {
  if (!data['region' + index]) return '';
  return data['detail' + index]?.trim() || data['block' + index] ? '도로명 미정' : '상세 미정';
}

function streetParts(data, index) {
  if (!index && originDeferred(data)) return ['출발지 미정'];
  const street = data['a' + index] || '';
  const name = data['site' + index]?.name;
  return [street, areaAddressStatus(data, index), name && !street.includes(name) ? name : ''].filter(
    Boolean,
  );
}

function locationParts(data, index) {
  const street = streetParts(data, index);
  if (!index && originDeferred(data)) return street;
  const block = data['blockUnknown' + index] ? '동 미정' : data['block' + index];
  return [...street, block].filter(Boolean);
}

function locationName(data, index) {
  return locationParts(data, index).join(' · ');
}

function addressHistory(data, index) {
  const parts = [...locationParts(data, index), data['detail' + index]].filter(Boolean);
  const full = parts.join(' · ');
  // The region stays visible in the editable answer. A building name can
  // stand in for a street, so keep the complete address in that case.
  const regionOnly = !!data['region' + index] && !data['site' + index]?.name;
  const street = streetParts(data, index);
  return {
    full,
    detail: regionOnly ? parts.slice(1).join(' · ') : full,
    street: (regionOnly ? street.slice(1) : street).join(' · '),
    regionOnly,
  };
}

function addressParts(d, i) {
  return [
    ...locationParts(d, i),
    d['detail' + i],
    i && d.pending
      ? d.a1
        ? '상세 미정'
        : '주소 미정'
      : vehicleOnly(d)
        ? d['handoff' + i]
        : d['skip' + i] || floorUnknown(d['f' + i])
          ? '층수 미정'
          : floor(d['f' + i]),
  ].filter(Boolean);
}

function address(d, i) {
  return addressParts(d, i).join(' · ');
}

export {
  originDeferred,
  areaAddressStatus,
  streetParts,
  locationParts,
  locationName,
  addressHistory,
  addressParts,
  address,
};
