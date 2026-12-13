import { floorLevel, floorUnknown, floorValid, norm } from '@move-estimate-lab/quote-domain';

const floor = floorLevel.label;

const hasFloor = (d, i) => floorValid(d['f' + i]) || floorUnknown(d['f' + i]) || Boolean(d['skip' + i]);

function numericFloorEntry(data, index) {
  const value = norm(data['f' + index]);
  if (data['skip' + index] || floorUnknown(value))
    return {
      kind: 'skip',
      digits: '',
    };
  if (value === '반지하')
    return {
      kind: 'half',
      digits: '',
    };
  const match = /^(지하|지상|B|-)?(\d*(?:\.\d*)?)층?$/i.exec(value);
  if (!match)
    return {
      kind: 'ground',
      digits: '',
      legacy: data['f' + index],
    };
  const below = /^(지하|B|-)$/i.test(match[1] || '');
  return {
    kind: below ? 'basement' : 'ground',
    digits: match[2],
  };
}

function floorFromUnit(detail) {
  const level = detail.match(/^(?:(지하|지상)\s*)?([1-9]\d{0,2}(?:\.5)?)\s*층(?=$|[\s,·]|\d+호)/u);
  if (level) return (level[1] === '지하' ? '지하 ' : '') + level[2];
  // Use the conventional floor + two-digit unit pattern only for a leading,
  // unambiguous room number. Entrance notes can mention other rooms/floors.
  const room = detail.match(/^([1-9]\d?)(\d{2})\s*호(?=$|[\s,·(])/u);
  if (
    !room ||
    room[2] === '00' ||
    /(?:\d\s*[층호]|지하|반지하|복층|옥탑|별관)/u.test(detail.slice(room[0].length))
  )
    return '';
  return room[1];
}

export function inferUnitFloor(data, index) {
  const source = data['floorSource' + index];
  if (
    data['skip' + index] ||
    source === 'manual' ||
    (data['f' + index] && source !== 'unit')
  )
    return false;
  const level = floorFromUnit(data['detail' + index] || '');
  if (level === (data['f' + index] || '')) return false;
  if (level) {
    data['f' + index] = level;
    data['floorSource' + index] = 'unit';
  } else {
    delete data['f' + index];
    delete data['floorSource' + index];
  }
  return true;
}

export function floorInput(data, index) {
  const entry = numericFloorEntry(data, index);
  const disabled = entry.kind === 'skip' || entry.kind === 'half';
  const value = disabled ? (entry.kind === 'half' ? '반지하' : '미정') : entry.digits;
  const label = entry.legacy ? '층수 · ' + entry.legacy
    : entry.kind === 'basement' ? '지하 몇 층인가요?' : '몇 층인가요?';
  const fieldLabel = entry.legacy ? label : entry.kind === 'basement' ? '지하 층수' : '층수';
  const validNumber = !disabled && floorValid(value);
  const landing = validNumber && value.endsWith('.5');
  const alternate = landing ? value.slice(0, -2) : value + '.5';
  return {
    kind: entry.kind, value, label, fieldLabel, disabled,
    step: {
      value: validNumber ? alternate : '',
      text: landing ? '−0.5층' : '+0.5층',
      label: validNumber ? (entry.kind === 'basement' ? '지하 ' : '') + alternate + '층으로 변경' : '반 층 더하기',
    },
  };
}

export {
  floor,
  hasFloor,
  numericFloorEntry,
  floorFromUnit,
};
