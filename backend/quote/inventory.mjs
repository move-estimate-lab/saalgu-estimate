import catalogGroups from "./catalog.json" with {type:"json"};

import { truck } from './plan.mjs';

// No bulky items remains true when changing the packing service for the same home.
// A van has a separate itinerary and must establish its own cargo.
export function noBulkyItems(record) {
  return !!record.size && record.size !== truck && !record.inventory?.length &&
    record.largeItemStatus === '목록이 전부예요';
}

// A populated list or a packing answer supersedes a prior whole-list deferral.
export function hasInventoryAnswer(record) {
  return Boolean(record.inventory?.length || record.largeItemStatus || record.looseItemStatus);
}

// Public item names and handling capabilities from the guest estimate catalog.
// Prices belong to the local estimator. Catalog entries carry no prices.
export const itemCatalog = (() => {
  const families = new Map(Object.values(catalogGroups).flatMap(Object.entries));
  const unspecifiedSizes = {
    냉장고: ['일반형', '양문형', '김치냉장고'],
    세탁기: ['일반형(통돌이)', '드럼형', '워시타워', '세탁건조 일체형']
  };
  function typeOf(name) {
    return name.split('(')[0].trim();
  }
  // One index owns category membership and the distinction between a type
  // and a size. Search, missing answers and the chooser use the same facts.
  const entries = Object.entries(catalogGroups).flatMap(([category, group]) =>
    Object.entries(group).map(([name, variants]) => {
      const sections = new Map();
      for (const option of variants) {
        const kind = typeOf(option.name);
        if (!sections.has(kind)) sections.set(kind, []);
        sections.get(kind).push(option.name);
      }
      const legacy = (Object.hasOwn(unspecifiedSizes, name) ? unspecifiedSizes[name] : [])
        .filter(label => !variants.some(option => option.name === label));
      const hasSizes = variants.some(option => typeOf(option.name) !== option.name);
      return {
        category, name, variants, sections, legacy, hasSizes,
        asksType: sections.size > 1 || !hasSizes,
        single: !legacy.length && variants.length === 1 && variants[0].name === name,
      };
    })
  );
  const byName = new Map(entries.map(entry => [entry.name, entry]));
  const describe = name => byName.get(name);

  function selected(item) {
    if (item.sizeUnspecified) return undefined;
    const variants = families.get(item.name) || [];
    return variants.find(option => option.name === item.description) || (!item.description && variants.length === 1 && variants[0].name === item.name ? variants[0] : undefined);
  }
  function possibleWork(item) {
    const exact = selected(item);
    const family = families.get(item.name) || [];
    const candidates = exact ? [exact] : item.sizeUnspecified && item.description
      ? family.filter(option => typeOf(option.name) === item.description)
      : family;
    return {
      canDisassemble: candidates.some(option => option.canDisassemble),
      canInstall: candidates.some(option => option.canInstall),
    };
  }
  function choose(item, name, {
    sizeOnly,
    sizeUnspecified
  } = {}) {
    const family = item && describe(item.name);
    if (!family) return;
    if (name && !family.legacy.includes(name) && !family.sections.has(name) &&
        !family.variants.some(option => option.name === name)) return;
    if (name) {
      item.description = name;
      delete item.specUnknown;
    } else {
      delete item.description;
      item.specUnknown = true;
    }
    if (!name && sizeOnly) item.sizeOnly = sizeOnly;else delete item.sizeOnly;
    if (name && sizeUnspecified) item.sizeUnspecified = true;else delete item.sizeUnspecified;
    // An uncertain size does not withdraw an existing request. Clear it
    // only when no compatible variant remains. Never add work by default.
    const work = possibleWork(item);
    if (!work.canDisassemble) {
      delete item.disassemble;
      delete item.selfDisassembly;
      delete item.disassemblyStatus;
    }
    if (!work.canInstall) {
      delete item.install;
      delete item.installationStatus;
    }
    if (!work.canInstall && !work.canDisassemble) delete item.workStatus;
  }
  return {
    families,
    entries,
    describe,
    unspecifiedSizes,
    typeOf,
    selected,
    possibleWork,
    choose
  };
})();
