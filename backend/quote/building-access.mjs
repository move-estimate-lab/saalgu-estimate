// Building evidence and a requested carrying method are independent. Selecting
// a different method never implies that a building manager approved it.
function restriction(data, index) {
  if (data['lift' + index] === '없어요') return 'absent';
  if (data['use' + index] === '불가능해요') return 'restricted';
}

function updateSource(data, index) {
  const sources = new Set(Object.values(data['evidence' + index] || {}));
  if (!sources.has('building')) delete data['recordAsOf' + index];
  if (!sources.size) {
    delete data['evidence' + index];
    delete data['source' + index];
    return;
  }
  data['source' + index] = sources.size > 1 ? 'mixed' : sources.has('building') ? 'building' : 'customer';
}

// Do not mutate nested evidence shared with a previous saved revision.
function clearRestriction(data, index) {
  const reason = restriction(data, index);
  if (!reason) return;
  const sources = { ...data['evidence' + index] };
  if (reason === 'absent') {
    delete data['lift' + index];
    delete sources.lift;
  }
  delete data['use' + index];
  delete sources.use;
  data['evidence' + index] = sources;
  updateSource(data, index);
}

function record(data, index, field, value) {
  delete data['equipmentOnly' + index];
  const sources = { ...data['evidence' + index] };
  if (field === 'use' && !data['lift' + index] && data['way' + index] === '엘리베이터') {
    data['lift' + index] = '있어요';
    sources.lift = 'customer';
  }
  data[field + index] = value;
  sources[field] = 'customer';
  if (field === 'lift' && value !== '있어요') {
    delete data['use' + index];
    delete sources.use;
  }
  if (restriction(data, index) && data['way' + index] === '엘리베이터') delete data['way' + index];
  data['evidence' + index] = sources;
  updateSource(data, index);
}

export const buildingAccess = { restriction, clearRestriction, record, updateSource };
