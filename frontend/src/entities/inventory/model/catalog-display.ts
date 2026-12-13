import { itemCatalog } from '@move-estimate-lab/quote-domain';

const common = ['냉장고', '세탁기', '침대', '소파', '책상'];
const appliance = '에어컨';
export const quickFamilies = {
  standard: common,
  packing: [...common, appliance],
};

export const reminders = ['냉장고', '세탁기', '침대', appliance];

// Examples are hints, never a second list of which items are selectable.
const examples: Readonly<Record<string, string[]>> = {
  가전: ['건조기', '에어컨', 'TV'],
  가구: ['매트리스', '옷장', '책장'],
  박스류: ['상자', '옷봉투', '아이스박스'],
  기타: ['유모차', '여행가방', '화분'],
  운동기구: ['러닝머신', '실내자전거'],
};

function categories() {
  const groups = new Map<string, string[]>();
  for (const { category, name } of itemCatalog.entries) {
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category)!.push(name);
  }
  return Array.from(groups, ([label, names]) => {
    const featured = (examples[label] ?? []).filter(name => names.includes(name));
    const rest = names.filter(name => !featured.includes(name)).sort((a, b) => a.localeCompare(b, 'ko'));
    return { label, hint: featured.join(' · '), names: [...featured, ...rest] };
  });
}
export const catalogCategories = categories();

// Preserve catalog and saved values in millimetres. A desk should read
// identically in a size picker, a search result and the estimate document.
function size(family: string, raw: string) {
  if (family === '책상' && /^\d{4}$/.test(raw)) return Number(raw) / 10 + 'cm';
  return raw.replace(/(\d+도어)(디스플레이)/g, '$1 $2');
}

function detail(family: string, label: string, heading = family) {
  const [type, ...sizes] = label.split(/[()]/).filter(Boolean);
  if (!type) return '';
  const prefix = type === heading && sizes.length ? ''
    : type.length > heading.length && type.endsWith(heading) ? type.slice(0, -heading.length) : type;
  return [prefix, ...sizes.map(part => size(family, part))].filter(Boolean).join(' · ');
}

function full(family: string, label: string) {
  return label.replace(/\(([^()]+)\)$/, (_, raw: string) => '(' + size(family, raw) + ')');
}

export const specificationLabel = { detail, full };
